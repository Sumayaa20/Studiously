// Studiously back end
// Express serves the front end from /public and a small REST API at /api/...
// Every API route reads and writes SQL Server through the mssql package.

require("dotenv").config();
const path = require("path");
const express = require("express");
const sql = require("mssql");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ---------- Database connection ----------
const pool = new sql.ConnectionPool({
  server: process.env.DB_SERVER || "localhost",
  port: Number(process.env.DB_PORT) || 1433,
  database: process.env.DB_NAME || "Studiously",
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: { encrypt: false, trustServerCertificate: true }, // fine for a local database
});
const db = pool.connect();
db.then(
  () => console.log("Connected to SQL Server"),
  (err) => console.error("Could not connect to SQL Server:", err.message),
);

// ---------- What each API resource looks like ----------
// fields: the columns the browser is allowed to send, with their SQL type
// clean:  turns what the browser sent into a safe value (or undefined if invalid)
const isDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const RESOURCES = {
  subjects: {
    table: "Subjects",
    select: "SELECT id, name, color FROM Subjects ORDER BY id",
    required: ["name"],
    fields: {
      name: [sql.NVarChar(100), (v) => String(v ?? "").trim() || undefined],
      color: [
        sql.VarChar(9),
        (v) => (/^#[0-9a-f]{3,8}$/i.test(v) ? v : undefined),
      ],
    },
  },
  tasks: {
    table: "Tasks",
    select:
      "SELECT id, title, subjectId, CONVERT(varchar(10), due, 23) AS due, done FROM Tasks ORDER BY id",
    required: ["title", "subjectId"],
    fields: {
      title: [sql.NVarChar(200), (v) => String(v ?? "").trim() || undefined],
      subjectId: [
        sql.Int,
        (v) => (Number.isInteger(+v) && +v > 0 ? +v : undefined),
      ],
      due: [
        sql.VarChar(10),
        (v) => (v === null || v === "" ? null : isDate(v) ? v : undefined),
      ],
      done: [sql.Bit, (v) => (typeof v === "boolean" ? v : undefined)],
    },
  },
  sessions: {
    table: "Sessions",
    select:
      "SELECT id, subjectId, minutes, CONVERT(varchar(10), [day], 23) AS [day] FROM Sessions ORDER BY id",
    required: ["subjectId", "minutes", "day"],
    fields: {
      subjectId: [
        sql.Int,
        (v) => (Number.isInteger(+v) && +v > 0 ? +v : undefined),
      ],
      minutes: [
        sql.Int,
        (v) => (Number.isInteger(+v) && +v > 0 ? +v : undefined),
      ],
      day: [sql.VarChar(10), (v) => (isDate(v) ? v : undefined)],
    },
  },
};

// Look up the resource named in the URL, e.g. /api/tasks -> RESOURCES.tasks
function resource(req, res) {
  const r = RESOURCES[req.params.resource];
  if (!r) res.status(404).json({ error: "Unknown resource" });
  return r;
}

// Keep only known fields that passed their check
function pick(r, body) {
  const out = {};
  for (const [key, [, clean]] of Object.entries(r.fields)) {
    if (body && key in body) {
      const v = clean(body[key]);
      if (v !== undefined) out[key] = v;
    }
  }
  return out;
}

// Build a request with one @parameter per field (parameters stop SQL injection)
async function request(r, data) {
  const req = (await db).request();
  for (const [key, value] of Object.entries(data))
    req.input(key, r.fields[key][0], value);
  return req;
}

// ---------- Routes ----------
// GET /api/subjects | /api/tasks | /api/sessions  -> list everything
app.get("/api/:resource", async (req, res) => {
  const r = resource(req, res);
  if (!r) return;
  const result = await (await db).request().query(r.select);
  res.json(result.recordset);
});

// POST /api/:resource  -> create one row, reply with it and its new id
app.post("/api/:resource", async (req, res) => {
  const r = resource(req, res);
  if (!r) return;
  const data = pick(r, req.body);
  const missing = r.required.filter((k) => !(k in data));
  if (missing.length)
    return res.status(400).json({ error: `Missing or invalid: ${missing}` });
  const cols = Object.keys(data);
  const result = await (
    await request(r, data)
  ).query(
    `INSERT INTO ${r.table} (${cols.map((c) => `[${c}]`).join(", ")})
     OUTPUT INSERTED.id
     VALUES (${cols.map((c) => `@${c}`).join(", ")})`,
  );
  res.status(201).json({ ...data, id: result.recordset[0].id });
});

// PATCH /api/:resource/:id  -> change some fields, e.g. { "done": true }
app.patch("/api/:resource/:id", async (req, res) => {
  const r = resource(req, res);
  if (!r) return;
  const id = Number(req.params.id);
  const data = pick(r, req.body);
  const cols = Object.keys(data);
  if (!Number.isInteger(id) || !cols.length)
    return res.status(400).json({ error: "Nothing to update" });
  const q = await request(r, data);
  q.input("id", sql.Int, id);
  const result = await q.query(
    `UPDATE ${r.table} SET ${cols.map((c) => `[${c}] = @${c}`).join(", ")} WHERE id = @id`,
  );
  if (!result.rowsAffected[0])
    return res.status(404).json({ error: "Not found" });
  res.json({ id, ...data });
});

// DELETE /api/:resource/:id  -> remove one row (deleting a subject also removes
// its tasks and sessions, because of ON DELETE CASCADE in db/schema.sql)
app.delete("/api/:resource/:id", async (req, res) => {
  const r = resource(req, res);
  if (!r) return;
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Bad id" });
  const result = await (await db)
    .request()
    .input("id", sql.Int, id)
    .query(`DELETE FROM ${r.table} WHERE id = @id`);
  if (!result.rowsAffected[0])
    return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

// Any error above (for example, the database is not running) ends up here
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ error: "Server error" });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () =>
  console.log(`Studiously running at http://localhost:${PORT}`),
);

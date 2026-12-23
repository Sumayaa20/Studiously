-- Studiously database
-- Run this once in SQL Server, for example with the VS Code "SQL Server (mssql)" extension.

IF DB_ID('Studiously') IS NULL
  CREATE DATABASE Studiously;
GO

USE Studiously;
GO

IF OBJECT_ID('Subjects') IS NULL
CREATE TABLE Subjects (
  id        INT IDENTITY(1,1) PRIMARY KEY,
  name      NVARCHAR(100) NOT NULL,
  color     VARCHAR(9)    NOT NULL DEFAULT '#b48c94',
  createdAt DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

IF OBJECT_ID('Tasks') IS NULL
CREATE TABLE Tasks (
  id        INT IDENTITY(1,1) PRIMARY KEY,
  title     NVARCHAR(200) NOT NULL,
  subjectId INT           NOT NULL REFERENCES Subjects(id) ON DELETE CASCADE,
  due       DATE          NULL,
  done      BIT           NOT NULL DEFAULT 0,
  createdAt DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

IF OBJECT_ID('Sessions') IS NULL
CREATE TABLE Sessions (
  id        INT IDENTITY(1,1) PRIMARY KEY,
  subjectId INT       NOT NULL REFERENCES Subjects(id) ON DELETE CASCADE,
  minutes   INT       NOT NULL CHECK (minutes > 0),
  [day]     DATE      NOT NULL,
  createdAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- A few starter subjects so the app is not empty (delete these if you like)
IF NOT EXISTS (SELECT 1 FROM Subjects)
  INSERT INTO Subjects (name, color) VALUES
    ('Biology',  '#8aa894'),
    ('Calculus', '#8e9bb3'),
    ('History',  '#c4a084');
GO
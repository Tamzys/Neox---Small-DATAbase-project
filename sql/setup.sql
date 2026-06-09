-- Create the database if it does not exist
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'ModernSiteDB')
BEGIN
    CREATE DATABASE ModernSiteDB;
END
GO

USE ModernSiteDB;
GO

-- Drop table if recreating
IF OBJECT_ID('dbo.Scores', 'U') IS NOT NULL
    DROP TABLE dbo.Scores;
GO

-- Scores table
CREATE TABLE dbo.Scores (
    Id            INT          IDENTITY(1,1) PRIMARY KEY,
    Username      NVARCHAR(50) NOT NULL,
    CurrentScore  INT          NOT NULL,
    HighScore     INT          NOT NULL,
    CreatedAt     DATETIME2    DEFAULT GETDATE()
);
GO

-- Index for leaderboard queries
CREATE NONCLUSTERED INDEX IX_Scores_HighScore
    ON dbo.Scores (HighScore DESC, CreatedAt DESC);
GO

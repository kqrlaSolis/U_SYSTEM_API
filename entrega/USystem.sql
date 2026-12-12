-- U SYSTEM | Script completo de la base de datos (MySQL 8)
-- Uso: mysql -u root -p --default-character-set=utf8mb4 < USystem.sql

-- =====================================================================
-- U SYSTEM | Creación de la base de datos
-- Motor: MySQL 8.x | Regla del proyecto: solo los comentarios van en español
-- =====================================================================
CREATE DATABASE IF NOT EXISTS USystem
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE USystem;

-- Usuario de aplicación con privilegios mínimos (cambiar la contraseña antes de ejecutar)
-- CREATE USER 'USystemApp'@'localhost' IDENTIFIED BY 'CHANGE_ME';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON USystem.* TO 'USystemApp'@'localhost';
-- FLUSH PRIVILEGES;

-- =====================================================================
-- U SYSTEM | Seguridad, roles, permisos y auditoría
-- Motor: MySQL 8.x | Tablas y columnas en PascalCase (inglés)
-- Regla del proyecto: solo los comentarios van en español
-- =====================================================================
USE USystem;

CREATE TABLE IF NOT EXISTS Users (
  Id BIGINT NOT NULL AUTO_INCREMENT,
  FirstName VARCHAR(100) NOT NULL,
  PaternalLastName VARCHAR(100) NOT NULL,
  MaternalLastName VARCHAR(100) NULL,
  Email VARCHAR(150) NOT NULL,
  Username VARCHAR(50) NOT NULL,
  PasswordHash VARCHAR(255) NOT NULL,
  Phone VARCHAR(20) NULL,
  IsActive TINYINT(1) NOT NULL DEFAULT 1,
  MustChangePassword TINYINT(1) NOT NULL DEFAULT 1,
  FailedAttempts INT NOT NULL DEFAULT 0,
  LockedUntil DATETIME NULL,
  LastLoginAt DATETIME NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqUsersEmail (Email),
  UNIQUE KEY UqUsersUsername (Username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS RefreshTokens (
  Id BIGINT NOT NULL AUTO_INCREMENT,
  UserId BIGINT NOT NULL,
  TokenHash VARCHAR(255) NOT NULL,
  ExpiresAt DATETIME NOT NULL,
  RevokedAt DATETIME NULL,
  IpAddress VARCHAR(45) NULL,
  UserAgent VARCHAR(255) NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  CONSTRAINT FkRefreshTokensUserId FOREIGN KEY (UserId) REFERENCES Users (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS PasswordResetTokens (
  Id BIGINT NOT NULL AUTO_INCREMENT,
  UserId BIGINT NOT NULL,
  TokenHash VARCHAR(255) NOT NULL,
  ExpiresAt DATETIME NOT NULL,
  UsedAt DATETIME NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  CONSTRAINT FkPasswordResetTokensUserId FOREIGN KEY (UserId) REFERENCES Users (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS Roles (
  Id INT NOT NULL AUTO_INCREMENT,
  Name VARCHAR(80) NOT NULL,
  Description VARCHAR(255) NULL,
  IsSystem TINYINT(1) NOT NULL DEFAULT 0,
  IsActive TINYINT(1) NOT NULL DEFAULT 1,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqRolesName (Name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS Permissions (
  Id INT NOT NULL AUTO_INCREMENT,
  Code VARCHAR(100) NOT NULL,
  Module VARCHAR(50) NOT NULL,
  Description VARCHAR(255) NOT NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqPermissionsCode (Code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS RolePermissions (
  RoleId INT NOT NULL,
  PermissionId INT NOT NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (RoleId, PermissionId),
  CONSTRAINT FkRolePermissionsRoleId FOREIGN KEY (RoleId) REFERENCES Roles (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkRolePermissionsPermissionId FOREIGN KEY (PermissionId) REFERENCES Permissions (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS UserRoles (
  UserId BIGINT NOT NULL,
  RoleId INT NOT NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (UserId, RoleId),
  CONSTRAINT FkUserRolesUserId FOREIGN KEY (UserId) REFERENCES Users (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkUserRolesRoleId FOREIGN KEY (RoleId) REFERENCES Roles (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS AuditLogs (
  Id BIGINT NOT NULL AUTO_INCREMENT,
  UserId BIGINT NULL,
  Action VARCHAR(50) NOT NULL,
  Module VARCHAR(50) NOT NULL,
  Entity VARCHAR(50) NOT NULL,
  EntityId VARCHAR(50) NULL,
  OldValue JSON NULL,
  NewValue JSON NULL,
  IpAddress VARCHAR(45) NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  KEY IxAuditLogsModuleCreatedAt (Module, CreatedAt),
  CONSTRAINT FkAuditLogsUserId FOREIGN KEY (UserId) REFERENCES Users (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- =====================================================================
-- U SYSTEM | Catálogos académicos
-- Motor: MySQL 8.x | Tablas y columnas en PascalCase (inglés)
-- Regla del proyecto: solo los comentarios van en español
-- =====================================================================
USE USystem;

CREATE TABLE IF NOT EXISTS Careers (
  Id INT NOT NULL AUTO_INCREMENT,
  Code VARCHAR(20) NOT NULL,
  Name VARCHAR(150) NOT NULL,
  Level VARCHAR(30) NOT NULL,
  TermCount TINYINT NOT NULL,
  TotalCredits SMALLINT NOT NULL,
  Modality VARCHAR(100) NOT NULL,
  IsActive TINYINT(1) NOT NULL DEFAULT 1,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqCareersCode (Code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS Subjects (
  Id INT NOT NULL AUTO_INCREMENT,
  Code VARCHAR(20) NOT NULL,
  Name VARCHAR(150) NOT NULL,
  Credits TINYINT NOT NULL,
  TheoryHours TINYINT NOT NULL,
  PracticeHours TINYINT NOT NULL,
  IsActive TINYINT(1) NOT NULL DEFAULT 1,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqSubjectsCode (Code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS AcademicTerms (
  Id INT NOT NULL AUTO_INCREMENT,
  Code VARCHAR(10) NOT NULL,
  Name VARCHAR(100) NOT NULL,
  AcademicYear SMALLINT NOT NULL,
  TermNumber TINYINT NOT NULL,
  StartDate DATE NOT NULL,
  EndDate DATE NOT NULL,
  EnrollmentStartDate DATE NOT NULL,
  EnrollmentEndDate DATE NOT NULL,
  ReEnrollmentStartDate DATE NOT NULL,
  ReEnrollmentEndDate DATE NOT NULL,
  ExamStartDate DATE NOT NULL,
  ExamEndDate DATE NOT NULL,
  GradeReportCloseDate DATE NOT NULL,
  Status VARCHAR(20) NOT NULL DEFAULT 'Planned',
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqAcademicTermsCode (Code),
  KEY IxAcademicTermsStatus (Status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS StudyPlans (
  Id INT NOT NULL AUTO_INCREMENT,
  CareerId INT NOT NULL,
  Code VARCHAR(20) NOT NULL,
  Version VARCHAR(20) NOT NULL,
  StartDate DATE NOT NULL,
  EndDate DATE NULL,
  TotalCredits SMALLINT NOT NULL,
  IsCurrent TINYINT(1) NOT NULL DEFAULT 0,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqStudyPlansCareerCodeVersion (CareerId, Code, Version),
  CONSTRAINT FkStudyPlansCareerId FOREIGN KEY (CareerId) REFERENCES Careers (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS StudyPlanSubjects (
  StudyPlanId INT NOT NULL,
  SubjectId INT NOT NULL,
  TermNumber TINYINT NOT NULL,
  Type VARCHAR(20) NOT NULL DEFAULT 'Mandatory',
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (StudyPlanId, SubjectId),
  CONSTRAINT FkStudyPlanSubjectsStudyPlanId FOREIGN KEY (StudyPlanId) REFERENCES StudyPlans (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkStudyPlanSubjectsSubjectId FOREIGN KEY (SubjectId) REFERENCES Subjects (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS SubjectPrerequisites (
  StudyPlanId INT NOT NULL,
  SubjectId INT NOT NULL,
  PrerequisiteSubjectId INT NOT NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (StudyPlanId, SubjectId, PrerequisiteSubjectId),
  CONSTRAINT FkSubjectPrerequisitesStudyPlanId FOREIGN KEY (StudyPlanId) REFERENCES StudyPlans (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkSubjectPrerequisitesSubjectId FOREIGN KEY (SubjectId) REFERENCES Subjects (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkSubjectPrerequisitesPrerequisiteSubjectId FOREIGN KEY (PrerequisiteSubjectId) REFERENCES Subjects (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS CourseMaterials (
  Id INT NOT NULL AUTO_INCREMENT,
  SubjectId INT NOT NULL,
  AcademicTermId INT NULL,
  Type VARCHAR(20) NOT NULL,
  Title VARCHAR(200) NOT NULL,
  Description TEXT NULL,
  Url VARCHAR(500) NULL,
  FilePath VARCHAR(500) NULL,
  IsActive TINYINT(1) NOT NULL DEFAULT 1,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  CONSTRAINT FkCourseMaterialsSubjectId FOREIGN KEY (SubjectId) REFERENCES Subjects (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkCourseMaterialsAcademicTermId FOREIGN KEY (AcademicTermId) REFERENCES AcademicTerms (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- =====================================================================
-- U SYSTEM | Operación académica
-- Motor: MySQL 8.x | Tablas y columnas en PascalCase (inglés)
-- Regla del proyecto: solo los comentarios van en español
-- =====================================================================
USE USystem;

CREATE TABLE IF NOT EXISTS Teachers (
  Id INT NOT NULL AUTO_INCREMENT,
  EmployeeNumber VARCHAR(20) NOT NULL,
  FirstName VARCHAR(100) NOT NULL,
  PaternalLastName VARCHAR(100) NOT NULL,
  MaternalLastName VARCHAR(100) NULL,
  Email VARCHAR(150) NOT NULL,
  Phone VARCHAR(20) NULL,
  Specialty VARCHAR(150) NULL,
  UserId BIGINT NULL,
  IsActive TINYINT(1) NOT NULL DEFAULT 1,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqTeachersEmployeeNumber (EmployeeNumber),
  UNIQUE KEY UqTeachersEmail (Email),
  CONSTRAINT FkTeachersUserId FOREIGN KEY (UserId) REFERENCES Users (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS TeacherSubjects (
  TeacherId INT NOT NULL,
  SubjectId INT NOT NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (TeacherId, SubjectId),
  CONSTRAINT FkTeacherSubjectsTeacherId FOREIGN KEY (TeacherId) REFERENCES Teachers (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkTeacherSubjectsSubjectId FOREIGN KEY (SubjectId) REFERENCES Subjects (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS ClassGroups (
  Id INT NOT NULL AUTO_INCREMENT,
  AcademicTermId INT NOT NULL,
  SubjectId INT NOT NULL,
  TeacherId INT NOT NULL,
  Code VARCHAR(20) NOT NULL,
  Classroom VARCHAR(50) NULL,
  Capacity SMALLINT NOT NULL,
  EnrolledCount SMALLINT NOT NULL DEFAULT 0,
  Status VARCHAR(20) NOT NULL DEFAULT 'Open',
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqClassGroupsTermCode (AcademicTermId, Code),
  CONSTRAINT FkClassGroupsAcademicTermId FOREIGN KEY (AcademicTermId) REFERENCES AcademicTerms (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkClassGroupsSubjectId FOREIGN KEY (SubjectId) REFERENCES Subjects (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkClassGroupsTeacherId FOREIGN KEY (TeacherId) REFERENCES Teachers (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS ClassGroupSchedules (
  Id INT NOT NULL AUTO_INCREMENT,
  ClassGroupId INT NOT NULL,
  DayOfWeek TINYINT NOT NULL,
  StartTime TIME NOT NULL,
  EndTime TIME NOT NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  CONSTRAINT FkClassGroupSchedulesClassGroupId FOREIGN KEY (ClassGroupId) REFERENCES ClassGroups (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS Students (
  Id BIGINT NOT NULL AUTO_INCREMENT,
  StudentNumber VARCHAR(20) NOT NULL,
  CareerId INT NOT NULL,
  StudyPlanId INT NOT NULL,
  EnrollmentTermId INT NOT NULL,
  FirstName VARCHAR(100) NOT NULL,
  PaternalLastName VARCHAR(100) NOT NULL,
  MaternalLastName VARCHAR(100) NULL,
  Curp VARCHAR(18) NOT NULL,
  BirthDate DATE NOT NULL,
  Gender VARCHAR(20) NOT NULL,
  Email VARCHAR(150) NULL,
  Phone VARCHAR(20) NULL,
  AddressLine VARCHAR(200) NULL,
  City VARCHAR(100) NULL,
  State VARCHAR(100) NULL,
  PostalCode VARCHAR(10) NULL,
  Status VARCHAR(20) NOT NULL DEFAULT 'Applicant',
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqStudentsStudentNumber (StudentNumber),
  UNIQUE KEY UqStudentsCurp (Curp),
  KEY IxStudentsFullName (PaternalLastName, MaternalLastName, FirstName),
  CONSTRAINT FkStudentsCareerId FOREIGN KEY (CareerId) REFERENCES Careers (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkStudentsStudyPlanId FOREIGN KEY (StudyPlanId) REFERENCES StudyPlans (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkStudentsEnrollmentTermId FOREIGN KEY (EnrollmentTermId) REFERENCES AcademicTerms (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS StudentGuardians (
  Id BIGINT NOT NULL AUTO_INCREMENT,
  StudentId BIGINT NOT NULL,
  FullName VARCHAR(150) NOT NULL,
  Relationship VARCHAR(50) NOT NULL,
  Phone VARCHAR(20) NULL,
  Email VARCHAR(150) NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  CONSTRAINT FkStudentGuardiansStudentId FOREIGN KEY (StudentId) REFERENCES Students (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS DocumentTypes (
  Id INT NOT NULL AUTO_INCREMENT,
  Name VARCHAR(100) NOT NULL,
  IsMandatory TINYINT(1) NOT NULL DEFAULT 1,
  AppliesToLevel VARCHAR(30) NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqDocumentTypesName (Name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS StudentDocuments (
  Id BIGINT NOT NULL AUTO_INCREMENT,
  StudentId BIGINT NOT NULL,
  DocumentTypeId INT NOT NULL,
  Status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  FilePath VARCHAR(500) NULL,
  Notes VARCHAR(500) NULL,
  ValidatedBy BIGINT NULL,
  ValidatedAt DATETIME NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqStudentDocumentsStudentType (StudentId, DocumentTypeId),
  CONSTRAINT FkStudentDocumentsStudentId FOREIGN KEY (StudentId) REFERENCES Students (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkStudentDocumentsDocumentTypeId FOREIGN KEY (DocumentTypeId) REFERENCES DocumentTypes (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkStudentDocumentsValidatedBy FOREIGN KEY (ValidatedBy) REFERENCES Users (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS Enrollments (
  Id BIGINT NOT NULL AUTO_INCREMENT,
  StudentId BIGINT NOT NULL,
  AcademicTermId INT NOT NULL,
  CareerId INT NOT NULL,
  Type VARCHAR(20) NOT NULL DEFAULT 'Enrollment',
  Status VARCHAR(20) NOT NULL DEFAULT 'Active',
  Notes VARCHAR(500) NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqEnrollmentsStudentTerm (StudentId, AcademicTermId),
  KEY IxEnrollmentsTermStatus (AcademicTermId, Status),
  CONSTRAINT FkEnrollmentsStudentId FOREIGN KEY (StudentId) REFERENCES Students (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkEnrollmentsAcademicTermId FOREIGN KEY (AcademicTermId) REFERENCES AcademicTerms (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkEnrollmentsCareerId FOREIGN KEY (CareerId) REFERENCES Careers (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS EnrollmentClassGroups (
  EnrollmentId BIGINT NOT NULL,
  ClassGroupId INT NOT NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (EnrollmentId, ClassGroupId),
  CONSTRAINT FkEnrollmentClassGroupsEnrollmentId FOREIGN KEY (EnrollmentId) REFERENCES Enrollments (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkEnrollmentClassGroupsClassGroupId FOREIGN KEY (ClassGroupId) REFERENCES ClassGroups (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- =====================================================================
-- U SYSTEM | Seguimiento académico y vistas
-- Motor: MySQL 8.x | Tablas y columnas en PascalCase (inglés)
-- Regla del proyecto: solo los comentarios van en español
-- =====================================================================
USE USystem;

CREATE TABLE IF NOT EXISTS Grades (
  Id BIGINT NOT NULL AUTO_INCREMENT,
  EnrollmentId BIGINT NOT NULL,
  ClassGroupId INT NOT NULL,
  Partial1 DECIMAL(5,2) NULL,
  Partial2 DECIMAL(5,2) NULL,
  Partial3 DECIMAL(5,2) NULL,
  Ordinary DECIMAL(5,2) NULL,
  FinalScore DECIMAL(5,2) NULL,
  AttemptNumber TINYINT NOT NULL DEFAULT 1,
  EvaluationType VARCHAR(20) NOT NULL DEFAULT 'Ordinary',
  Status VARCHAR(20) NOT NULL DEFAULT 'InProgress',
  IsReportClosed TINYINT(1) NOT NULL DEFAULT 0,
  ClosedAt DATETIME NULL,
  ClosedBy BIGINT NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqGradesEnrollmentGroupAttempt (EnrollmentId, ClassGroupId, AttemptNumber),
  CONSTRAINT FkGradesEnrollmentId FOREIGN KEY (EnrollmentId) REFERENCES Enrollments (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkGradesClassGroupId FOREIGN KEY (ClassGroupId) REFERENCES ClassGroups (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkGradesClosedBy FOREIGN KEY (ClosedBy) REFERENCES Users (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;


-- Kardex por alumno: una fila por materia cursada y evaluación
CREATE OR REPLACE VIEW TranscriptView AS
SELECT
  Student.Id AS StudentId,
  Student.StudentNumber,
  CONCAT_WS(' ', Student.FirstName, Student.PaternalLastName, Student.MaternalLastName) AS FullName,
  Career.Code AS CareerCode,
  AcademicTerm.Code AS AcademicTermCode,
  Subject.Code AS SubjectCode,
  Subject.Name AS SubjectName,
  Subject.Credits,
  Grade.FinalScore,
  Grade.EvaluationType,
  Grade.AttemptNumber,
  Grade.Status,
  Grade.IsReportClosed
FROM Grades AS Grade
JOIN Enrollments AS Enrollment ON Enrollment.Id = Grade.EnrollmentId
JOIN Students AS Student ON Student.Id = Enrollment.StudentId
JOIN Careers AS Career ON Career.Id = Student.CareerId
JOIN AcademicTerms AS AcademicTerm ON AcademicTerm.Id = Enrollment.AcademicTermId
JOIN ClassGroups AS ClassGroup ON ClassGroup.Id = Grade.ClassGroupId
JOIN Subjects AS Subject ON Subject.Id = ClassGroup.SubjectId
WHERE Enrollment.Status = 'Active'
  AND Enrollment.DeletedAt IS NULL
  AND Grade.DeletedAt IS NULL;

-- Avance académico: cada materia cuenta una sola vez con su mejor calificación
CREATE OR REPLACE VIEW AcademicProgressView AS
SELECT
  Student.Id AS StudentId,
  Student.StudentNumber,
  Student.CareerId,
  StudyPlan.TotalCredits AS PlanTotalCredits,
  COALESCE(SUM(CASE WHEN BestAttempt.IsPassed = 1 THEN BestAttempt.Credits ELSE 0 END), 0) AS ApprovedCredits,
  ROUND(COALESCE(SUM(CASE WHEN BestAttempt.IsPassed = 1 THEN BestAttempt.Credits ELSE 0 END), 0)
        / NULLIF(StudyPlan.TotalCredits, 0) * 100, 2) AS ProgressPercentage,
  COUNT(CASE WHEN BestAttempt.IsPassed = 1 THEN BestAttempt.SubjectId END) AS ApprovedSubjects,
  ROUND(AVG(BestAttempt.BestScore), 2) AS GradePointAverage
FROM Students AS Student
JOIN StudyPlans AS StudyPlan ON StudyPlan.Id = Student.StudyPlanId
LEFT JOIN (
  SELECT
    Enrollment.StudentId,
    Subject.Id AS SubjectId,
    Subject.Credits,
    MAX(Grade.FinalScore) AS BestScore,
    MAX(CASE WHEN Grade.Status = 'Passed' THEN 1 ELSE 0 END) AS IsPassed
  FROM Grades AS Grade
  JOIN Enrollments AS Enrollment ON Enrollment.Id = Grade.EnrollmentId AND Enrollment.Status = 'Active'
  JOIN ClassGroups AS ClassGroup ON ClassGroup.Id = Grade.ClassGroupId
  JOIN Subjects AS Subject ON Subject.Id = ClassGroup.SubjectId
  GROUP BY Enrollment.StudentId, Subject.Id, Subject.Credits
) AS BestAttempt ON BestAttempt.StudentId = Student.Id
WHERE Student.DeletedAt IS NULL
  AND Student.Status = 'Active'
GROUP BY Student.Id, Student.StudentNumber, Student.CareerId, StudyPlan.TotalCredits;

-- =====================================================================
-- U SYSTEM | Finanzas
-- Motor: MySQL 8.x | Tablas y columnas en PascalCase (inglés)
-- Regla del proyecto: solo los comentarios van en español
-- =====================================================================
USE USystem;

CREATE TABLE IF NOT EXISTS PaymentConcepts (
  Id INT NOT NULL AUTO_INCREMENT,
  Code VARCHAR(20) NOT NULL,
  Name VARCHAR(150) NOT NULL,
  BaseAmount DECIMAL(12,2) NOT NULL,
  IsRecurring TINYINT(1) NOT NULL DEFAULT 0,
  IsActive TINYINT(1) NOT NULL DEFAULT 1,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqPaymentConceptsCode (Code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS PaymentPlans (
  Id INT NOT NULL AUTO_INCREMENT,
  CareerId INT NULL,
  AcademicTermId INT NOT NULL,
  Name VARCHAR(150) NOT NULL,
  InstallmentCount TINYINT NOT NULL,
  IsActive TINYINT(1) NOT NULL DEFAULT 1,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  CONSTRAINT FkPaymentPlansCareerId FOREIGN KEY (CareerId) REFERENCES Careers (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkPaymentPlansAcademicTermId FOREIGN KEY (AcademicTermId) REFERENCES AcademicTerms (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS Scholarships (
  Id INT NOT NULL AUTO_INCREMENT,
  Name VARCHAR(150) NOT NULL,
  Type VARCHAR(20) NOT NULL DEFAULT 'Percentage',
  Value DECIMAL(12,2) NOT NULL,
  IsActive TINYINT(1) NOT NULL DEFAULT 1,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqScholarshipsName (Name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS StudentScholarships (
  Id BIGINT NOT NULL AUTO_INCREMENT,
  StudentId BIGINT NOT NULL,
  ScholarshipId INT NOT NULL,
  AcademicTermId INT NOT NULL,
  AssignedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqStudentScholarshipsStudentTerm (StudentId, AcademicTermId),
  CONSTRAINT FkStudentScholarshipsStudentId FOREIGN KEY (StudentId) REFERENCES Students (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkStudentScholarshipsScholarshipId FOREIGN KEY (ScholarshipId) REFERENCES Scholarships (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkStudentScholarshipsAcademicTermId FOREIGN KEY (AcademicTermId) REFERENCES AcademicTerms (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS Charges (
  Id BIGINT NOT NULL AUTO_INCREMENT,
  StudentId BIGINT NOT NULL,
  AcademicTermId INT NOT NULL,
  PaymentConceptId INT NOT NULL,
  Amount DECIMAL(12,2) NOT NULL,
  Discount DECIMAL(12,2) NOT NULL DEFAULT 0,
  Surcharge DECIMAL(12,2) NOT NULL DEFAULT 0,
  DueDate DATE NOT NULL,
  Status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  KEY IxChargesStudentStatus (StudentId, Status),
  KEY IxChargesDueDate (DueDate),
  CONSTRAINT FkChargesStudentId FOREIGN KEY (StudentId) REFERENCES Students (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkChargesAcademicTermId FOREIGN KEY (AcademicTermId) REFERENCES AcademicTerms (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkChargesPaymentConceptId FOREIGN KEY (PaymentConceptId) REFERENCES PaymentConcepts (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS Payments (
  Id BIGINT NOT NULL AUTO_INCREMENT,
  StudentId BIGINT NOT NULL,
  ChargeId BIGINT NOT NULL,
  Amount DECIMAL(12,2) NOT NULL,
  Method VARCHAR(20) NOT NULL,
  Reference VARCHAR(100) NULL,
  PaymentDate DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ReceiptNumber VARCHAR(30) NOT NULL,
  UserId BIGINT NOT NULL,
  Status VARCHAR(20) NOT NULL DEFAULT 'Applied',
  CancelledAt DATETIME NULL,
  CancellationReason VARCHAR(255) NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqPaymentsReceiptNumber (ReceiptNumber),
  CONSTRAINT FkPaymentsStudentId FOREIGN KEY (StudentId) REFERENCES Students (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkPaymentsChargeId FOREIGN KEY (ChargeId) REFERENCES Charges (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkPaymentsUserId FOREIGN KEY (UserId) REFERENCES Users (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- =====================================================================
-- U SYSTEM | Trámites, notificaciones y configuración
-- Motor: MySQL 8.x | Tablas y columnas en PascalCase (inglés)
-- Regla del proyecto: solo los comentarios van en español
-- =====================================================================
USE USystem;

CREATE TABLE IF NOT EXISTS ProcedureTypes (
  Id INT NOT NULL AUTO_INCREMENT,
  Code VARCHAR(20) NOT NULL,
  Name VARCHAR(150) NOT NULL,
  PaymentConceptId INT NULL,
  IsActive TINYINT(1) NOT NULL DEFAULT 1,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqProcedureTypesCode (Code),
  CONSTRAINT FkProcedureTypesPaymentConceptId FOREIGN KEY (PaymentConceptId) REFERENCES PaymentConcepts (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS Procedures (
  Id BIGINT NOT NULL AUTO_INCREMENT,
  ProcedureTypeId INT NOT NULL,
  StudentId BIGINT NOT NULL,
  FolioNumber VARCHAR(30) NOT NULL,
  Status VARCHAR(20) NOT NULL DEFAULT 'Requested',
  RequestedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  IssuedAt DATETIME NULL,
  FilePath VARCHAR(500) NULL,
  UserId BIGINT NOT NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqProceduresFolioNumber (FolioNumber),
  CONSTRAINT FkProceduresProcedureTypeId FOREIGN KEY (ProcedureTypeId) REFERENCES ProcedureTypes (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkProceduresStudentId FOREIGN KEY (StudentId) REFERENCES Students (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkProceduresUserId FOREIGN KEY (UserId) REFERENCES Users (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS NotificationTemplates (
  Id INT NOT NULL AUTO_INCREMENT,
  Code VARCHAR(50) NOT NULL,
  SubjectLine VARCHAR(200) NOT NULL,
  Body TEXT NOT NULL,
  IsActive TINYINT(1) NOT NULL DEFAULT 1,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqNotificationTemplatesCode (Code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS Notifications (
  Id BIGINT NOT NULL AUTO_INCREMENT,
  TemplateId INT NOT NULL,
  StudentId BIGINT NULL,
  RecipientEmail VARCHAR(150) NOT NULL,
  Status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  SentAt DATETIME NULL,
  ErrorMessage VARCHAR(500) NULL,
  RetryCount TINYINT NOT NULL DEFAULT 0,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  KEY IxNotificationsStatus (Status),
  CONSTRAINT FkNotificationsTemplateId FOREIGN KEY (TemplateId) REFERENCES NotificationTemplates (Id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT FkNotificationsStudentId FOREIGN KEY (StudentId) REFERENCES Students (Id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS SystemSettings (
  Id INT NOT NULL AUTO_INCREMENT,
  SettingKey VARCHAR(100) NOT NULL,
  SettingValue VARCHAR(500) NOT NULL,
  ValueType VARCHAR(20) NOT NULL DEFAULT 'String',
  Category VARCHAR(50) NOT NULL,
  Description VARCHAR(255) NULL,
  CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CreatedBy BIGINT NULL,
  UpdatedAt DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  UpdatedBy BIGINT NULL,
  DeletedAt DATETIME NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY UqSystemSettingsSettingKey (SettingKey)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- =====================================================================
-- U SYSTEM | Datos semilla
-- Motor: MySQL 8.x | Tablas y columnas en PascalCase (inglés)
-- Regla del proyecto: solo los comentarios van en español
-- =====================================================================
USE USystem;

-- Roles del sistema

INSERT INTO Roles (Id, Name, Description, IsSystem, IsActive) VALUES
  (1, 'Administrator', 'Full access to every module, users and roles included.', 1, 1),
  (2, 'Registrar', 'Students, documents, enrollments, re-enrollments, transcripts and procedures.', 1, 1),
  (3, 'Finance', 'Charges, payments, scholarships, receipts and account statements.', 1, 1),
  (4, 'ProgramCoordinator', 'Careers, study plans, subjects, teachers, class groups and academic progress.', 1, 1),
  (5, 'Teacher', 'Grade capture for assigned class groups.', 1, 1),
  (6, 'ReadOnly', 'Read-only access to every module.', 1, 1);

-- Catálogo de permisos (definido por el sistema, no se crea desde la UI)

INSERT INTO Permissions (Id, Code, Module, Description) VALUES
  (1, 'Users.View', 'Users', 'View users'),
  (2, 'Users.Create', 'Users', 'Create users'),
  (3, 'Users.Edit', 'Users', 'Edit users and activate or deactivate accounts'),
  (4, 'Roles.View', 'Roles', 'View roles and permissions'),
  (5, 'Roles.Create', 'Roles', 'Create roles'),
  (6, 'Roles.Edit', 'Roles', 'Edit roles and their permissions'),
  (7, 'Roles.Delete', 'Roles', 'Delete or deactivate roles'),
  (8, 'Roles.Assign', 'Roles', 'Assign roles to users'),
  (9, 'AuditLogs.View', 'AuditLogs', 'View the audit log'),
  (10, 'Careers.View', 'Careers', 'View careers'),
  (11, 'Careers.Create', 'Careers', 'Create careers'),
  (12, 'Careers.Edit', 'Careers', 'Edit careers'),
  (13, 'Careers.Delete', 'Careers', 'Delete or deactivate careers'),
  (14, 'StudyPlans.View', 'StudyPlans', 'View study plans'),
  (15, 'StudyPlans.Create', 'StudyPlans', 'Create study plans'),
  (16, 'StudyPlans.Edit', 'StudyPlans', 'Edit study plans, curriculum and prerequisites'),
  (17, 'StudyPlans.Delete', 'StudyPlans', 'Delete or deactivate study plans'),
  (18, 'Subjects.View', 'Subjects', 'View subjects'),
  (19, 'Subjects.Create', 'Subjects', 'Create subjects'),
  (20, 'Subjects.Edit', 'Subjects', 'Edit subjects'),
  (21, 'Subjects.Delete', 'Subjects', 'Delete or deactivate subjects'),
  (22, 'AcademicTerms.View', 'AcademicTerms', 'View academic terms'),
  (23, 'AcademicTerms.Create', 'AcademicTerms', 'Create academic terms'),
  (24, 'AcademicTerms.Edit', 'AcademicTerms', 'Edit academic terms'),
  (25, 'AcademicTerms.Open', 'AcademicTerms', 'Open an academic term for enrollment'),
  (26, 'AcademicTerms.Close', 'AcademicTerms', 'Close an academic term'),
  (27, 'CourseMaterials.View', 'CourseMaterials', 'View course materials'),
  (28, 'CourseMaterials.Create', 'CourseMaterials', 'Create course materials'),
  (29, 'CourseMaterials.Edit', 'CourseMaterials', 'Edit course materials'),
  (30, 'CourseMaterials.Delete', 'CourseMaterials', 'Delete or deactivate course materials'),
  (31, 'Teachers.View', 'Teachers', 'View teachers'),
  (32, 'Teachers.Create', 'Teachers', 'Create teachers'),
  (33, 'Teachers.Edit', 'Teachers', 'Edit teachers and their enabled subjects'),
  (34, 'Teachers.Delete', 'Teachers', 'Delete or deactivate teachers'),
  (35, 'ClassGroups.View', 'ClassGroups', 'View class groups and schedules'),
  (36, 'ClassGroups.Create', 'ClassGroups', 'Create class groups'),
  (37, 'ClassGroups.Edit', 'ClassGroups', 'Edit class groups and schedules'),
  (38, 'ClassGroups.Delete', 'ClassGroups', 'Delete or cancel class groups'),
  (39, 'Students.View', 'Students', 'View students'),
  (40, 'Students.Create', 'Students', 'Create students'),
  (41, 'Students.Edit', 'Students', 'Edit students and change their status'),
  (42, 'Students.Delete', 'Students', 'Delete or deactivate students'),
  (43, 'StudentDocuments.View', 'StudentDocuments', 'View student documents'),
  (44, 'StudentDocuments.Upload', 'StudentDocuments', 'Upload student documents'),
  (45, 'StudentDocuments.Validate', 'StudentDocuments', 'Validate student documents'),
  (46, 'StudentDocuments.Reject', 'StudentDocuments', 'Reject student documents'),
  (47, 'Enrollments.View', 'Enrollments', 'View enrollments'),
  (48, 'Enrollments.Create', 'Enrollments', 'Create enrollments'),
  (49, 'Enrollments.Cancel', 'Enrollments', 'Cancel enrollments'),
  (50, 'ReEnrollments.View', 'ReEnrollments', 'View re-enrollments'),
  (51, 'ReEnrollments.Create', 'ReEnrollments', 'Create re-enrollments'),
  (52, 'ReEnrollments.Cancel', 'ReEnrollments', 'Cancel re-enrollments'),
  (53, 'ReEnrollments.AuthorizeException', 'ReEnrollments', 'Authorize re-enrollment exceptions'),
  (54, 'Grades.View', 'Grades', 'View grades'),
  (55, 'Grades.Capture', 'Grades', 'Capture grades'),
  (56, 'Grades.Modify', 'Grades', 'Modify grades after capture'),
  (57, 'Grades.CloseReport', 'Grades', 'Close a grade report'),
  (58, 'Grades.ReopenReport', 'Grades', 'Reopen a grade report'),
  (59, 'Transcript.View', 'Transcript', 'View transcripts'),
  (60, 'Transcript.Export', 'Transcript', 'Export transcripts to PDF'),
  (61, 'AcademicProgress.View', 'AcademicProgress', 'View academic progress'),
  (62, 'Payments.View', 'Payments', 'View charges and payments'),
  (63, 'Payments.Register', 'Payments', 'Register payments and generate charges'),
  (64, 'Payments.Cancel', 'Payments', 'Cancel payments'),
  (65, 'Payments.Waive', 'Payments', 'Waive charges'),
  (66, 'Scholarships.View', 'Scholarships', 'View scholarships'),
  (67, 'Scholarships.Create', 'Scholarships', 'Create scholarships'),
  (68, 'Scholarships.Edit', 'Scholarships', 'Edit scholarships'),
  (69, 'Scholarships.Assign', 'Scholarships', 'Assign scholarships to students'),
  (70, 'Procedures.View', 'Procedures', 'View procedures'),
  (71, 'Procedures.Request', 'Procedures', 'Request procedures'),
  (72, 'Procedures.Issue', 'Procedures', 'Issue procedure documents'),
  (73, 'Notifications.View', 'Notifications', 'View notifications and templates'),
  (74, 'Notifications.Send', 'Notifications', 'Send notifications and edit templates'),
  (75, 'Reports.View', 'Reports', 'View reports and the dashboard'),
  (76, 'Reports.Export', 'Reports', 'Export reports'),
  (77, 'Settings.View', 'Settings', 'View system settings'),
  (78, 'Settings.Edit', 'Settings', 'Edit system settings'),
  (79, 'Users.Delete', 'Users', 'Delete users (soft delete)');

-- Matriz de permisos por rol

INSERT INTO RolePermissions (RoleId, PermissionId) VALUES
  (1, 61),
  (1, 26),
  (1, 23),
  (1, 24),
  (1, 25),
  (1, 22),
  (1, 9),
  (1, 11),
  (1, 13),
  (1, 12),
  (1, 10),
  (1, 36),
  (1, 38),
  (1, 37),
  (1, 35),
  (1, 28),
  (1, 30),
  (1, 29),
  (1, 27),
  (1, 49),
  (1, 48),
  (1, 47),
  (1, 55),
  (1, 57),
  (1, 56),
  (1, 58),
  (1, 54),
  (1, 74),
  (1, 73),
  (1, 64),
  (1, 63),
  (1, 62),
  (1, 65),
  (1, 72),
  (1, 71),
  (1, 70),
  (1, 53),
  (1, 52),
  (1, 51),
  (1, 50),
  (1, 76),
  (1, 75),
  (1, 8),
  (1, 5),
  (1, 7),
  (1, 6),
  (1, 4),
  (1, 69),
  (1, 67),
  (1, 68),
  (1, 66),
  (1, 78),
  (1, 77),
  (1, 46),
  (1, 44),
  (1, 45),
  (1, 43),
  (1, 40),
  (1, 42),
  (1, 41),
  (1, 39),
  (1, 15),
  (1, 17),
  (1, 16),
  (1, 14),
  (1, 19),
  (1, 21),
  (1, 20),
  (1, 18),
  (1, 32),
  (1, 34),
  (1, 33),
  (1, 31),
  (1, 60),
  (1, 59),
  (1, 2),
  (1, 3),
  (1, 1),
  (1, 79),
  (2, 61),
  (2, 22),
  (2, 10),
  (2, 35),
  (2, 27),
  (2, 49),
  (2, 48),
  (2, 47),
  (2, 54),
  (2, 62),
  (2, 72),
  (2, 71),
  (2, 70),
  (2, 52),
  (2, 51),
  (2, 50),
  (2, 75),
  (2, 66),
  (2, 46),
  (2, 44),
  (2, 45),
  (2, 43),
  (2, 40),
  (2, 42),
  (2, 41),
  (2, 39),
  (2, 14),
  (2, 18),
  (2, 32),
  (2, 33),
  (2, 31),
  (2, 60),
  (2, 59),
  (3, 61),
  (3, 22),
  (3, 10),
  (3, 47),
  (3, 54),
  (3, 73),
  (3, 64),
  (3, 63),
  (3, 62),
  (3, 65),
  (3, 70),
  (3, 50),
  (3, 76),
  (3, 75),
  (3, 69),
  (3, 67),
  (3, 68),
  (3, 66),
  (3, 43),
  (3, 39),
  (3, 59),
  (4, 61),
  (4, 22),
  (4, 11),
  (4, 13),
  (4, 12),
  (4, 10),
  (4, 36),
  (4, 38),
  (4, 37),
  (4, 35),
  (4, 28),
  (4, 30),
  (4, 29),
  (4, 27),
  (4, 47),
  (4, 54),
  (4, 73),
  (4, 50),
  (4, 76),
  (4, 75),
  (4, 43),
  (4, 39),
  (4, 15),
  (4, 17),
  (4, 16),
  (4, 14),
  (4, 19),
  (4, 21),
  (4, 20),
  (4, 18),
  (4, 32),
  (4, 34),
  (4, 33),
  (4, 31),
  (4, 59),
  (5, 22),
  (5, 10),
  (5, 35),
  (5, 27),
  (5, 55),
  (5, 54),
  (5, 39),
  (5, 18),
  (5, 31),
  (6, 61),
  (6, 22),
  (6, 9),
  (6, 10),
  (6, 35),
  (6, 27),
  (6, 47),
  (6, 54),
  (6, 73),
  (6, 62),
  (6, 70),
  (6, 50),
  (6, 75),
  (6, 4),
  (6, 66),
  (6, 77),
  (6, 43),
  (6, 39),
  (6, 14),
  (6, 18),
  (6, 31),
  (6, 59),
  (6, 1);

-- Tipos de documento del expediente
INSERT INTO DocumentTypes (Id, Name, IsMandatory, AppliesToLevel) VALUES
  (1, 'Birth Certificate', 1, 'Bachelor'),
  (2, 'CURP', 1, 'Bachelor'),
  (3, 'High School Certificate', 1, 'Bachelor'),
  (4, 'Photographs', 1, 'Bachelor'),
  (5, 'Proof of Address', 1, 'Bachelor'),
  (6, 'Official Identification', 0, 'Bachelor');

-- Conceptos de pago
INSERT INTO PaymentConcepts (Id, Code, Name, BaseAmount, IsRecurring, IsActive) VALUES
  (1, 'Enrollment', 'Enrollment fee', 2500.00, 0, 1),
  (2, 'Tuition', 'Tuition', 3200.00, 1, 1),
  (3, 'ExtraordinaryExam', 'Extraordinary exam', 800.00, 0, 1),
  (4, 'Certificate', 'Certificate', 500.00, 0, 1);

-- Tipos de trámite
INSERT INTO ProcedureTypes (Id, Code, Name, PaymentConceptId, IsActive) VALUES
  (1, 'StudyCertificate', 'Certificate of studies', 4, 1),
  (2, 'TranscriptCopy', 'Academic transcript copy', 4, 1),
  (3, 'CompletionLetter', 'Completion letter', 4, 1);

-- Plantillas de notificación
INSERT INTO NotificationTemplates (Id, Code, SubjectLine, Body, IsActive) VALUES
  (1, 'PaymentReminder', 'Upcoming payment', 'Dear {{GuardianName}}, the payment for {{StudentName}} is due on {{DueDate}}.', 1),
  (2, 'TermOpen', 'Enrollment period open', 'The enrollment period {{TermCode}} is now open.', 1),
  (3, 'GradesPublished', 'Grades published', 'The grades for {{StudentName}} are available.', 1);

-- Parámetros del sistema
INSERT INTO SystemSettings (Id, SettingKey, SettingValue, ValueType, Category, Description) VALUES
  (1, 'Login.MaxFailedAttempts', '5', 'Int', 'Security', 'Failed attempts before locking the account'),
  (2, 'Login.LockoutMinutes', '15', 'Int', 'Security', 'Lockout duration in minutes'),
  (3, 'Password.MinLength', '8', 'Int', 'Security', 'Minimum password length'),
  (4, 'Jwt.AccessTokenMinutes', '15', 'Int', 'Security', 'Access token lifetime'),
  (5, 'Jwt.RefreshTokenDays', '7', 'Int', 'Security', 'Refresh token lifetime'),
  (6, 'PasswordReset.ExpirationMinutes', '30', 'Int', 'Security', 'Password reset token lifetime'),
  (7, 'Grades.MaxScore', '10', 'Decimal', 'Grades', 'Maximum grade'),
  (8, 'Grades.MinPassingScore', '7', 'Decimal', 'Grades', 'Minimum passing grade'),
  (9, 'Grades.MaxRecurrenceAttempts', '2', 'Int', 'Grades', 'Maximum attempts to retake a failed subject'),
  (10, 'Grades.MaxExtraordinaryAttempts', '2', 'Int', 'Grades', 'Maximum extraordinary attempts'),
  (11, 'Grades.MaxRemedialAttempts', '1', 'Int', 'Grades', 'Maximum remedial attempts'),
  (12, 'ReEnrollment.MaxSubjects', '8', 'Int', 'Academic', 'Maximum subjects per term'),
  (13, 'Payments.SurchargeType', 'Percentage', 'String', 'Finance', 'Surcharge type: Percentage or Amount'),
  (14, 'Payments.SurchargeValue', '10', 'Decimal', 'Finance', 'Surcharge value (10% of the outstanding balance)'),
  (15, 'Payments.InstallmentsPerTerm', '4', 'Int', 'Finance', 'Monthly installments per term'),
  (16, 'Students.NumberFormat', 'YYYY-CCC-NNNN', 'String', 'Students', 'Student number format'),
  (17, 'Storage.Provider', 'S3', 'String', 'Storage', 'File storage provider: Local or S3'),
  (18, 'Storage.MaxFileSizeMb', '10', 'Int', 'Storage', 'Maximum upload size in megabytes'),
  (19, 'Storage.AllowedExtensions', 'pdf,jpg,jpeg,png', 'String', 'Storage', 'Allowed file extensions'),
  (20, 'Localization.DefaultLanguage', 'es', 'String', 'Localization', 'Default interface language'),
  (21, 'Localization.AvailableLanguages', 'es,en', 'String', 'Localization', 'Languages available in the interface');

-- Usuario administrador inicial.
-- El hash BCrypt se genera desde la API; nunca se guarda la contraseña en texto plano.
-- INSERT INTO Users (FirstName, PaternalLastName, Email, Username, PasswordHash, MustChangePassword)
-- VALUES ('System', 'Administrator', 'admin@usystem.local', 'Administrator', '<BCryptHash>', 1);
-- INSERT INTO UserRoles (UserId, RoleId) VALUES (LAST_INSERT_ID(), 1);


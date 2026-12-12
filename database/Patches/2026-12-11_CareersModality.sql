-- =====================================================================
-- U SYSTEM | Parche: Careers.Modality admite varias modalidades separadas por coma
-- Para bases ya creadas antes de este cambio; las nuevas lo traen en 02_AcademicCatalogs.sql.
-- Se puede ejecutar más de una vez: solo amplía la columna, no modifica datos.
-- Sin USE: corre en la base a la que estés conectado (en Railway se llama `railway`, en local `USystem`).
-- =====================================================================

ALTER TABLE Careers MODIFY COLUMN Modality VARCHAR(100) NOT NULL;

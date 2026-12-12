// Acceso a datos de calificaciones.
using USystem.Domain.Entities;

namespace USystem.Domain.Interfaces;

// Alumno inscrito en un grupo, con la inscripción a la que se captura la calificación
public record ClassGroupStudent(
    long EnrollmentId,
    string StudentNumber,
    string FirstName,
    string PaternalLastName,
    string? MaternalLastName);

public interface IGradeRepository
{
    // Alumnos con inscripción vigente en el grupo, por apellido
    Task<IReadOnlyList<ClassGroupStudent>> GetStudentsAsync(int ClassGroupId, CancellationToken Cancellation = default);

    Task<IReadOnlyList<Grade>> GetByClassGroupAsync(int ClassGroupId, CancellationToken Cancellation = default);

    Task<Grade?> GetByEnrollmentAsync(long EnrollmentId, int ClassGroupId, CancellationToken Cancellation = default);

    Task<IReadOnlyList<Grade>> GetByEnrollmentIdAsync(long EnrollmentId, CancellationToken Cancellation = default);

    Task AddAsync(Grade Entity, CancellationToken Cancellation = default);

    void Update(Grade Entity);
}

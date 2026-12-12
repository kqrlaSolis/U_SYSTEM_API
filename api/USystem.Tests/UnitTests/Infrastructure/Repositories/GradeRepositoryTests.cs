// Pruebas de la lista de alumnos que se califican en un grupo.
using Microsoft.EntityFrameworkCore;
using USystem.Domain.Entities;
using USystem.Infrastructure.Persistence;
using USystem.Infrastructure.Repositories;

namespace USystem.Tests.UnitTests.Infrastructure.Repositories;

public class GradeRepositoryTests
{
    [Fact]
    public async Task GetStudentsReturnsActiveEnrollmentsOfTheGroupByLastName()
    {
        using var Context = new USystemDbContext(new DbContextOptionsBuilder<USystemDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString("N"))
            .Options);

        foreach (var (Id, LastName, Status, GroupId) in new[]
        {
            (1, "Zavala", "Draft", 5),
            (2, "Acosta", "Confirmed", 5),
            (3, "Beltrán", "Cancelled", 5),
            (4, "Castro", "Draft", 6),
        })
        {
            Context.Students.Add(new Student { Id = Id, StudentNumber = $"A{Id}", FirstName = "Ana", PaternalLastName = LastName });
            Context.Enrollments.Add(new Enrollment { Id = Id * 10, StudentId = Id, AcademicTermId = 1, Type = "Enrollment", Status = Status });
            Context.EnrollmentClassGroups.Add(new EnrollmentClassGroup { EnrollmentId = Id * 10, ClassGroupId = GroupId });
        }

        await Context.SaveChangesAsync();

        var Students = await new GradeRepository(Context).GetStudentsAsync(5);

        Assert.Equal(new long[] { 20, 10 }, Students.Select(Student => Student.EnrollmentId));
        Assert.Equal("A2", Students[0].StudentNumber);
    }
}

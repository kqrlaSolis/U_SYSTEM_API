// Pruebas de la búsqueda y el filtro del listado de inscripciones.
using Microsoft.EntityFrameworkCore;
using USystem.Domain.Common;
using USystem.Domain.Entities;
using USystem.Infrastructure.Persistence;
using USystem.Infrastructure.Repositories;

namespace USystem.Tests.UnitTests.Infrastructure.Repositories;

public class EnrollmentRepositoryTests
{
    private static async Task<USystemDbContext> CreateContextAsync()
    {
        var Context = new USystemDbContext(new DbContextOptionsBuilder<USystemDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString("N"))
            .Options);

        Context.Students.AddRange(
            new Student { Id = 1, StudentNumber = "2026-ISC-0001", FirstName = "Ana", PaternalLastName = "García", MaternalLastName = "López" },
            new Student { Id = 2, StudentNumber = "2026-DER-0002", FirstName = "Luis", PaternalLastName = "García" });
        Context.Enrollments.AddRange(
            new Enrollment { Id = 10, StudentId = 1, AcademicTermId = 1, Type = "Enrollment", Status = "Cancelled" },
            new Enrollment { Id = 11, StudentId = 1, AcademicTermId = 2, Type = "ReEnrollment", Status = "Draft" },
            new Enrollment { Id = 12, StudentId = 2, AcademicTermId = 1, Type = "Enrollment", Status = "Draft" });
        await Context.SaveChangesAsync();

        return Context;
    }

    [Theory]
    [InlineData("García", null, new long[] { 12, 11, 10 })]
    [InlineData("García Ana", null, new long[] { 11, 10 })]
    [InlineData("DER-0002", null, new long[] { 12 })]
    [InlineData("López", "Draft", new long[] { 11 })]
    [InlineData(null, "Cancelled", new long[] { 10 })]
    [InlineData("Nadie", null, new long[0])]
    public async Task GetPagedSearchesByStudentAndFiltersByStatus(string? Search, string? Status, long[] Expected)
    {
        using var Context = await CreateContextAsync();

        var Page = await new EnrollmentRepository(Context)
            .GetPagedAsync(new PagedQuery { Search = Search, Status = Status });

        Assert.Equal(Expected, Page.Items.Select(Item => Item.Id));
        Assert.Equal(Expected.Length, Page.TotalCount);
    }
}

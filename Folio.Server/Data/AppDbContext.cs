using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Folio.Server.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options), IDataProtectionKeyContext
{
    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Book> Books => Set<Book>();
    public DbSet<UserBook> UserBooks => Set<UserBook>();
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<DataProtectionKey>(k => k.HasKey(x => x.Id));

        modelBuilder.Entity<User>(user =>
        {
            user.Property(u => u.Role).HasConversion<string>().HasMaxLength(20);
            user.HasIndex(u => u.Username).IsUnique();
            user.HasIndex(u => u.Email).IsUnique();
            user.ToTable(t => t.HasCheckConstraint("ck_users_role", "role IN ('User', 'Admin')"));
        });

        modelBuilder.Entity<RefreshToken>()
            .HasIndex(t => t.UserId)
            .IsUnique();

        modelBuilder.Entity<Book>(book =>
        {
            book.Property(b => b.Title).HasMaxLength(255);
            book.Property(b => b.Author).HasMaxLength(255);
            book.HasIndex(b => b.GoogleVolumeId).IsUnique().HasFilter("google_volume_id IS NOT NULL");
        });

        modelBuilder.Entity<UserBook>(userBook =>
        {
            userBook.Property(ub => ub.Status)
                .HasMaxLength(20)
                .HasConversion(
                    v => v == Status.WantToRead ? "want_to_read"
                        : v == Status.Reading ? "reading"
                        : v == Status.Completed ? "completed"
                        : "dropped",
                    v => v == "want_to_read" ? Status.WantToRead
                        : v == "reading" ? Status.Reading
                        : v == "completed" ? Status.Completed
                        : Status.Dropped);

            userBook.HasIndex(ub => new { ub.UserId, ub.BookId }).IsUnique();
            userBook.HasOne(ub => ub.Book).WithMany().HasForeignKey(ub => ub.BookId);
            userBook.ToTable(t =>
            {
                t.HasCheckConstraint("ck_user_books_status",
                    "status IN ('want_to_read', 'reading', 'completed', 'dropped')");
                t.HasCheckConstraint("ck_user_books_rating", "rating BETWEEN 1 AND 5");
                t.HasCheckConstraint("ck_user_books_current_page", "current_page >= 0");
            });
        });
    }
}

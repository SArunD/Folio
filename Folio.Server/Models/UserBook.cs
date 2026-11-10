using System.Text.Json.Serialization;

namespace Folio.Server.Models;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum Status
{
    WantToRead,
    Reading,
    Completed,
    Dropped
}

public sealed class UserBook
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid UserId { get; set; }
    public Guid BookId { get; set; }
    public Status Status { get; set; } = Status.WantToRead;
    public int CurrentPage { get; set; }
    public int? Rating { get; set; }
    public string? Review { get; set; }
    public string Notes { get; set; } = "[]";
    public DateTime? StartedAt { get; set; }
    public DateTime? FinishedAt { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Book Book { get; set; } = null!;
}

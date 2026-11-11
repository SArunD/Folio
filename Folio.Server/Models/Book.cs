namespace Folio.Server.Models;

public sealed class Book
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public string Title { get; set; } = string.Empty;
    public string? Author { get; set; } = null;
    public int PageCount { get; set; }
    public string[] Topics { get; set; } = [];
    public int? PublishedYear { get; set; }
    public string? Description { get; set; }
    public string? Thumbnail { get; set; }
    public string? GoogleVolumeId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

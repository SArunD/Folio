namespace Folio.Server.Models.Auth;

public sealed class RefreshToken
{
    public int Id { get; set; }
    public Guid UserId { get; set; } = Guid.CreateVersion7();
    public string TokenHash { get; set; } = string.Empty;
    public bool IsRevoked { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresOn { get; set; }
}

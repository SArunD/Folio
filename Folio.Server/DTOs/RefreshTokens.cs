namespace Folio.Server.DTOs;

public sealed record RefreshTokenResponse(
    int Id,
    Guid UserId,
    string Username,
    string Email,
    bool IsRevoked,
    DateTime CreatedAt,
    DateTime ExpiresOn);

namespace Folio.Server.DTOs;

public sealed record AuthRequest(
    string Username,
    string Password);

public sealed record AuthResponse(
    string AccessToken,
    string RefreshToken,
    DateTime ExpiresOn);

public sealed record RefreshRequest(
    string RefreshToken);

public sealed record RefreshResponse(
    string AccessToken,
    string RefreshToken,
    DateTime ExpiresOn);

namespace Folio.Server.DTOs;

public sealed record AuthRequest(string Username, string Password);
public sealed record AuthResponse(string AccessToken, string RefreshToken, DateTime ExpiresOn);
public sealed record RefreshRequest(string AccessToken, string RefreshToken);

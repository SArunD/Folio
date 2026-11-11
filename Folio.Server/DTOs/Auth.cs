using System.ComponentModel.DataAnnotations;

namespace Folio.Server.DTOs;

public sealed record AuthRequest(
    [property: Required] string Username,
    [property: Required] string Password);

public sealed record AuthResponse(
    string AccessToken,
    string RefreshToken,
    DateTime ExpiresOn);

public sealed record RefreshRequest(
    [property: Required] string RefreshToken);

public sealed record RefreshResponse(
    string AccessToken,
    string RefreshToken,
    DateTime ExpiresOn);

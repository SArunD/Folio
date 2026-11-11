using System.ComponentModel.DataAnnotations;

namespace Folio.Server.DTOs;

public sealed record AuthRequest(
    [Required] string Username,
    [Required] string Password);

public sealed record AuthResponse(
    string AccessToken,
    string RefreshToken,
    DateTime ExpiresOn);

public sealed record RefreshRequest(
    [Required] string RefreshToken);

public sealed record RefreshResponse(
    string AccessToken,
    string RefreshToken,
    DateTime ExpiresOn);

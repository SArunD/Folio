using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Folio.Server.DTOs;

public sealed record AuthRequest(
    [Required] string Username,
    [Required] string Password,
    bool RememberMe = false);

public sealed record AuthResponse(
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? AccessToken,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? RefreshToken,
    DateTime ExpiresOn);

public sealed record RefreshRequest(
    string? RefreshToken);

public sealed record RefreshResponse(
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? AccessToken,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? RefreshToken,
    DateTime ExpiresOn);

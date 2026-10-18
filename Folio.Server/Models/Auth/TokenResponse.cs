namespace Folio.Server.Models.Auth;

public sealed record TokenResponse(string AccessToken, string TokenType = "Bearer", int ExpiresIn = 0);

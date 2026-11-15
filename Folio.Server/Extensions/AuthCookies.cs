namespace Folio.Server.Extensions;

public static class AuthCookies
{
    public const string AccessToken = "folio_access_token";
    public const string RefreshToken = "folio_refresh_token";
    public const string AccessTokenPath = "/api";
    public const string RefreshTokenPath = "/api/auth";
    public const int RefreshTokenLifetimeDays = 3;
    public const string UseCookieHeader = "X-Use-Cookie";

    public static bool UsesCookieAuth(this HttpRequest request)
    {
        var value = request.Headers[UseCookieHeader].ToString();
        return bool.TryParse(value, out var enabled) ? enabled : value == "1";
    }

    public static void AppendAuthCookies(this HttpResponse response, AuthResponse tokens)
    {
        response.Cookies.Append(
            AccessToken,
            tokens.AccessToken!,
            CreateOptions(AccessTokenPath, new DateTimeOffset(tokens.ExpiresOn)));
        response.Cookies.Append(
            RefreshToken,
            tokens.RefreshToken!,
            CreateOptions(
                RefreshTokenPath,
                DateTimeOffset.UtcNow.AddDays(RefreshTokenLifetimeDays)));
    }

    public static void DeleteAuthCookies(this HttpResponse response)
    {
        response.Cookies.Delete(AccessToken, CreateOptions(AccessTokenPath, DateTimeOffset.UnixEpoch));
        response.Cookies.Delete(RefreshToken, CreateOptions(RefreshTokenPath, DateTimeOffset.UnixEpoch));
    }

    private static CookieOptions CreateOptions(string path, DateTimeOffset expires) => new()
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Strict,
        Path = path,
        Expires = expires,
        IsEssential = true
    };
}

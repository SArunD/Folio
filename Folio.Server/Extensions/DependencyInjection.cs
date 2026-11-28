namespace Folio.Server.Extensions;

public static class DependencyInjection
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services)
    {
        services.AddScoped<ITokenService, TokenService>();
        services.AddScoped<IUserService, UserService>();
        services.AddHttpClient<IBookService, BookService>(client =>
            client.BaseAddress = new Uri("https://www.googleapis.com/books/v1/"));
        services.AddScoped<IUserBookService, UserBookService>();
        services.AddScoped<IRefreshTokenService, RefreshTokenService>();
        return services;
    }
}

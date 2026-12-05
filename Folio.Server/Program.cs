using System.Text;
using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

// 0. Logging & Data Protection
builder.Host.UseSerilog((context, services, configuration) => configuration
    .ReadFrom.Configuration(context.Configuration)
    .ReadFrom.Services(services)
    .Enrich.FromLogContext()
    .WriteTo.Console());
builder.Services.AddDataProtection()
    .PersistKeysToFileSystem(new DirectoryInfo("/app/keys"))
    .SetApplicationName("Folio");

// 1. JWT Config
var jwtSection = builder.Configuration.GetSection(JwtOptions.SectionName);
builder.Services.Configure<JwtOptions>(jwtSection);
var jwt = jwtSection.Get<JwtOptions>()
    ?? throw new InvalidOperationException("JwtOptions configuration is missing or invalid.");

if (string.IsNullOrWhiteSpace(jwt.SecretKey) || Encoding.UTF8.GetBytes(jwt.SecretKey).Length < 32)
{
    throw new InvalidOperationException("JwtOptions.SecretKey must be configured with at least 32 bytes (e.g. a 44-character base64 string).");
}

// 2. App Services
builder.Services.AddApplicationServices();

// 3. Database Context
builder.Services.AddDbContext<AppDbContext>(options => options
    .UseNpgsql(builder.Configuration.GetConnectionString("Default"))
    .UseSnakeCaseNamingConvention());

// 4. Authentication & Authorization
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt.Issuer,
            ValidateAudience = true,
            ValidAudience = jwt.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.SecretKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                if (context.Request.Headers.Authorization.Count == 0 &&
                    context.Request.Cookies.TryGetValue(AuthCookies.AccessToken, out var accessToken))
                {
                    context.Token = accessToken;
                }

                return Task.CompletedTask;
            },
            OnTokenValidated = async context =>
            {
                var identity = context.Principal?.Identity as ClaimsIdentity;
                if (identity is null ||
                    !Guid.TryParse(context.Principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var userId))
                {
                    context.Fail("Token does not contain a valid user ID.");
                    return;
                }

                var dbContext = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
                var role = await dbContext.Users
                    .AsNoTracking()
                    .Where(user => user.Id == userId)
                    .Select(user => (Role?)user.Role)
                    .SingleOrDefaultAsync();
                if (role is null)
                {
                    context.Fail("User account no longer exists.");
                    return;
                }

                foreach (var claim in identity.FindAll(ClaimTypes.Role).ToArray())
                {
                    identity.RemoveClaim(claim);
                }

                identity.AddClaim(new Claim(ClaimTypes.Role, role.Value.ToString()));
            }
        };
    });
builder.Services.AddAuthorization();

// 5. Controllers & Health Checks
builder.Services.AddControllers();
builder.Services.AddHealthChecks();

// 6. OpenAPI Docs
builder.Services.AddOpenApi(); 

// 7. Errors & Rate Limiting
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    // Global per-IP limit for every endpoint (defense in depth against scraping/abuse).
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                Window = TimeSpan.FromMinutes(1),
                PermitLimit = 120,
                QueueLimit = 0
            }));

    options.AddPolicy("auth", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                Window = TimeSpan.FromMinutes(1),
                PermitLimit = 10,
                QueueLimit = 0
            }));
});

// 8. Forwarded Headers
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    // Trust the default trusted networks / proxies; do not clear them.
});

// 9. App Config
var app = builder.Build();

// 10. Development Tooling
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi(); // Serves raw OpenAPI JSON at /openapi/v1.json
}

// 11. Security Headers
app.Use(async (context, next) =>
{
    var csp = string.Join(" ",
        "default-src 'none';",
        "script-src 'self';",
        "style-src 'self' https://fonts.googleapis.com;",
        "img-src 'self' data: https://books.google.com https://*.googleusercontent.com;",
        "connect-src 'self';",
        "font-src 'self' https://fonts.gstatic.com;",
        "manifest-src 'self';",
        "worker-src 'self';",
        "object-src 'none';",
        "frame-ancestors 'none';",
        "base-uri 'none';",
        "form-action 'self';",
        "upgrade-insecure-requests;"
    );
    context.Response.Headers["Content-Security-Policy"] = csp;
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["Referrer-Policy"] = "no-referrer-when-downgrade";
    context.Response.Headers["Permissions-Policy"] = "geolocation=(), camera=(), microphone=()";
    if (!app.Environment.IsDevelopment())
    {
        context.Response.Headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload";
    }
    await next();
});

// 12. Request Pipeline
app.UseForwardedHeaders();
app.UseSerilogRequestLogging();
app.UseExceptionHandler();
app.UseHttpsRedirection();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/health");

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapFallbackToFile("index.html");

app.Run();

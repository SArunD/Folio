# 1. Backend Build (.NET 11)
FROM mcr.microsoft.com/dotnet/sdk:11.0-alpine AS build
WORKDIR /src

# Disable telemetry and skip first-time setup during build
ENV DOTNET_CLI_TELEMETRY_OPTOUT=1 \
    DOTNET_SKIP_FIRST_TIME_EXPERIENCE=1

# Restore NuGet dependencies first to cache this layer
COPY Folio.Server/Folio.Server.csproj ./Folio.Server/
RUN dotnet restore ./Folio.Server/Folio.Server.csproj

# Copy server source and publish Release binaries without native AppHost
COPY Folio.Server/ ./Folio.Server/
RUN dotnet publish ./Folio.Server/Folio.Server.csproj \
    -c Release \
    -o /app/publish \
    --no-restore \
    -p:UseAppHost=false

# 2. Frontend Build (React + Vite + pnpm)
FROM node:22-alpine AS client-build
WORKDIR /src/Folio.Client

# Enable Corepack to use the exact pnpm version from package.json
RUN corepack enable

# Install dependencies from lockfile first to cache node_modules
COPY Folio.Client/package.json Folio.Client/pnpm-lock.yaml Folio.Client/pnpm-workspace.yaml ./
COPY Folio.Client/packages/ ./packages/
RUN pnpm install --frozen-lockfile

# Type-check and compile production assets into /src/Folio.Server/wwwroot
COPY Folio.Client/ ./
RUN pnpm exec tsc -b && pnpm exec vite build

# 3. Production Runtime (Hardened ASP.NET 11 Alpine)
FROM mcr.microsoft.com/dotnet/aspnet:11.0-alpine AS runtime
WORKDIR /app

# Install ICU globalization libs, wget for healthcheck, and isolate writable /app/keys directory
RUN apk add --no-cache icu-libs wget \
    && mkdir -p /app/keys /app/wwwroot \
    && chown -R $APP_UID:$APP_UID /app/keys \
    && chmod 700 /app/keys

# Copy app binaries and static assets as root-owned read-only files
COPY --from=build --chown=root:root --chmod=555 /app/publish ./
COPY --from=client-build --chown=root:root --chmod=555 /src/Folio.Server/wwwroot/ ./wwwroot/

# Set production runtime variables and disable diagnostics/telemetry
ENV ASPNETCORE_ENVIRONMENT=Production \
    ASPNETCORE_HTTP_PORTS=8080 \
    DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=false \
    DOTNET_CLI_TELEMETRY_OPTOUT=1 \
    DOTNET_EnableDiagnostics=0

# Run as built-in unprivileged user (UID 1654) on port 8080
USER $APP_UID
EXPOSE 8080

# Check container health over IPv4 loopback
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:8080/health || exit 1

ENTRYPOINT ["dotnet", "Folio.Server.dll"]
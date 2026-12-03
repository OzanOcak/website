---
title: "ASP.NET Core Web API: A Practical Developer Guide"
slug: aspnet-core-web-api-practical-developer-guide
description: Explore ASP.NET Core Web API development through layered architecture, C# fundamentals, dependency injection, Entity Framework Core, DTOs, JWT authentication, authorization, middleware, and database integration.
imageUrl: /images/aspnet-core.webp
author: O. Ocak
date: 03.12.2026
tags:
  - ASP.NET Core
  - C#
  - Web API
  - Entity Framework Core
  - Dependency Injection
  - JWT Authentication
  - Backend Development
published: true
---

A practical guide to the architecture, C# syntax, dependency injection, Entity Framework Core, routing, DTOs, authentication, authorization, middleware, and libraries used in the `oocak-aspnet` project.

---

# 1. Project Architecture & Folder Structure

## 1.1 What is layered architecture?

ASP.NET Core supports different architectural approaches. In our project, we use a **layered architecture**, also called N-tier architecture.

The main idea is to separate responsibilities:

- Controllers handle HTTP requests and responses.
- Services contain application/business logic.
- Data contains database access infrastructure.
- Models represent database entities.
- DTOs define the data exchanged through the API.
- Configurations define database mappings.
- Extensions organize application configuration.

Our structure:

```text
oocak-aspnet/
│
├── Controllers/
│   ├── Auth/
│   │   └── AuthController.cs
│   ├── PasswordRecovery/
│   │   └── PasswordController.cs
│   ├── AdminController.cs
│   └── ProfileController.cs
│
├── Data/
│   └── AppDbContext.cs
│
├── DTOs/
│   ├── AuthDtos.cs
│   ├── UserDtos.cs
│   └── PasswordDtos.cs
│
├── Models/
│   ├── User.cs
│   └── Comment.cs
│
├── Configurations/
│   ├── UserConfiguration.cs
│   └── CommentConfiguration.cs
│
├── Services/
│   ├── IUserService.cs
│   ├── UserService.cs
│   ├── IAuthService.cs
│   ├── AuthService.cs
│   ├── IPasswordService.cs
│   └── PasswordService.cs
│
├── Extensions/
│   ├── AuthenticationExtensions.cs
│   └── ServiceExtensions.cs
│
├── Migrations/
│
├── Program.cs
└── appsettings.json
```

### 1.2 Responsibilities of each folder

| Folder         | Responsibility                                      |
| -------------- | --------------------------------------------------- |
| Controllers    | HTTP endpoints, routing, HTTP status codes          |
| Data           | Database context and database access configuration  |
| DTOs           | Request and response contracts                      |
| Models         | Database entities                                   |
| Configurations | Entity Framework mapping rules                      |
| Services       | Business and application logic                      |
| Extensions     | Reusable application registration and configuration |
| Migrations     | Database schema version history                     |
| Program.cs     | Application startup and middleware pipeline         |

### 1.3 How a request travels through the application

Consider a user updating their password.

```text
React Frontend
      |
      | PATCH /api/users/1007/password
      v
PasswordController
      |
      | Calls UpdatePasswordAsync()
      v
IPasswordService
      |
      v
PasswordService
      |
      | Queries and updates database
      v
AppDbContext
      |
      v
Entity Framework Core
      |
      v
Database
```

The controller does not need to know how BCrypt works or how Entity Framework updates a database. It delegates those responsibilities to the service.

This separation makes the application easier to maintain, test, and extend.

### 1.4 Layered architecture vs. Clean Architecture

These terms are related, but they are not interchangeable.

**Layered architecture:**

Responsibilities are separated into folders or layers within an application.

**Clean Architecture:**

Responsibilities are separated into layers with explicit dependency rules. The inner application/domain layers should not depend on infrastructure frameworks or the database implementation.

For example, a larger Clean Architecture solution might look like:

```text
Solution/
│
├── MyApp.Domain/
├── MyApp.Application/
├── MyApp.Infrastructure/
└── MyApp.API/
```

For our current project, the existing layered structure is perfectly reasonable. We do not need to introduce additional projects just to follow an architectural label.

---

# 2. C# Syntax Cheat Sheet

Coming from JavaScript and TypeScript, some C# syntax will look unfamiliar. The following examples cover the syntax used in our backend.

## 2.1 Classes

A class is a blueprint for an object.

```csharp
public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
}
```

Equivalent TypeScript concept:

```typescript
class User {
  id: number;
  username: string;
  email: string;
}
```

C# properties use `{ get; set; }` to define how values are read and assigned.

- `get` retrieves the property value.
- `set` assigns a property value.

## 2.2 Records

A record is useful for representing data, particularly when value-based equality and immutable data are desirable.

```csharp
public record LoginResult(
    string? AccessToken,
    string? ErrorMessage,
    int StatusCode
);
```

Creating an instance:

```csharp
var result = new LoginResult(
    "jwt-token",
    null,
    200
);
```

Records are particularly useful for returning structured results without creating a full class.

A record is not automatically immutable in every possible form. Positional record properties are init-only by default, but records can also have mutable properties.

## 2.3 Tuples

Tuples let methods return multiple values without creating a dedicated result class.

For example:

```csharp
public async Task<(bool Success, string? Error)> UpdateUserNameAsync(
    int id,
    string name)
{
    if (string.IsNullOrWhiteSpace(name))
        return (false, "Name is empty.");

    return (true, null);
}
```

Calling the method:

```csharp
var (success, error) = await UpdateUserNameAsync(1, "Ozan");

if (!success)
{
    Console.WriteLine(error);
}
```

This is similar to returning an object from JavaScript:

```javascript
return {
  success: true,
  error: null,
};
```

The difference is that C# tuples have statically declared types.

### Named tuple values

```csharp
(bool Success, string? Error)
```

- `Success` is a boolean.
- `Error` is a nullable string.

The question mark means the value can be null.

## 2.4 Nullable reference types

C# distinguishes between nullable and non-nullable reference types.

```csharp
string username = "Ozan";
string? password = null;
```

`string` means the variable should not contain null.

`string?` means null is allowed.

This is particularly important when dealing with database records, optional OAuth passwords, and configuration values.

## 2.5 Null-forgiving operator (!)

The null-forgiving operator tells the compiler to suppress a nullable warning.

```csharp
var jwtKey = _config["Jwt:AccessKey"]!;
```

It does not perform a runtime null check.

If the configuration value is actually missing, the application can still fail.

A safer approach is:

```csharp
var jwtKey = _config["Jwt:AccessKey"]
    ?? throw new InvalidOperationException("JWT key is missing.");
```

This explicitly handles the missing configuration.

## 2.6 Async and await

ASP.NET applications frequently communicate with databases, email servers, and external APIs.

These operations are asynchronous.

```csharp
public async Task<IActionResult> GetUsers()
{
    var users = await _db.Users.ToListAsync();

    return Ok(users);
}
```

Important concepts:

- `async` allows the method to use `await`.
- `Task` represents an asynchronous operation.
- `await` waits for the asynchronous operation to finish without synchronously blocking the request thread.
- `Task<T>` represents an asynchronous operation that returns a value of type `T`.

Compare:

```csharp
public Task<User?> GetUserAsync(int id)
{
    return _db.Users.FindAsync(id).AsTask();
}
```

With:

```csharp
public async Task<User?> GetUserAsync(int id)
{
    return await _db.Users.FindAsync(id);
}
```

Both can be valid, depending on the API and implementation.

For database and network operations, prefer asynchronous methods such as:

```csharp
ToListAsync()
FirstOrDefaultAsync()
FindAsync()
SaveChangesAsync()
```

## 2.7 LINQ

LINQ stands for Language Integrated Query.

It allows querying collections and databases using C# expressions.

JavaScript:

```javascript
const admins = users
  .filter((user) => user.role === "admin")
  .sort((a, b) => a.id - b.id);
```

C#:

```csharp
var admins = await _db.Users
    .Where(u => u.Role == "admin")
    .OrderBy(u => u.Id)
    .ToListAsync();
```

Common LINQ methods:

| LINQ              | Similar JavaScript operation |
| ----------------- | ---------------------------- |
| Where             | filter                       |
| Select            | map                          |
| OrderBy           | sort ascending               |
| OrderByDescending | sort descending              |
| FirstOrDefault    | find first or undefined      |
| Any               | some                         |
| Count             | length/count                 |
| Skip              | skip                         |
| Take              | slice/limit                  |
| GroupBy           | groupBy                      |

### Pagination example

```csharp
public async Task<List<User>> GetUsersAsync(int page, int limit)
{
    return await _db.Users
        .OrderBy(u => u.Id)
        .Skip((page - 1) * limit)
        .Take(limit)
        .ToListAsync();
}
```

For production, validate `page` and `limit` so that they cannot be zero, negative, or excessively large.

## 2.8 Interfaces

An interface defines a contract that a class must implement.

```csharp
public interface IUserService
{
    Task<User?> GetUserAsync(int id);

    Task<bool> DeleteUserAsync(int id);
}
```

Implementation:

```csharp
public class UserService : IUserService
{
    public async Task<User?> GetUserAsync(int id)
    {
        // Database query
        return null;
    }

    public async Task<bool> DeleteUserAsync(int id)
    {
        // Delete logic
        return true;
    }
}
```

Interfaces are especially useful with dependency injection and unit testing.

---

# 3. Dependency Injection (DI)

Dependency Injection is one of the most important concepts in ASP.NET Core.

In Node.js, you might directly import a module:

```javascript
const userService = require("./services/userService");
```

In ASP.NET Core, dependencies are usually registered in the application's service container and injected where needed.

## 3.1 Registering services

In `Program.cs`:

```csharp
builder.Services.AddScoped<IUserService, UserService>();
```

This tells ASP.NET:

"When something requests `IUserService`, provide an instance of `UserService`."

## 3.2 Constructor injection

```csharp
public class UserController : ControllerBase
{
    private readonly IUserService _userService;

    public UserController(IUserService userService)
    {
        _userService = userService;
    }
}
```

ASP.NET automatically resolves the dependency and passes it to the constructor.

The controller does not manually instantiate the service:

```csharp
// Avoid manually creating dependencies like this:
var service = new UserService();
```

That would tightly couple the controller to a specific implementation.

## 3.3 Service lifetimes

ASP.NET Core provides three common service lifetimes.

### Transient

```csharp
builder.Services.AddTransient<IEmailService, EmailService>();
```

A new instance is created each time the service is requested from the container.

### Scoped

```csharp
builder.Services.AddScoped<IUserService, UserService>();
```

One instance is created per HTTP request scope.

This is commonly used for application services and Entity Framework Core's database context.

### Singleton

```csharp
builder.Services.AddSingleton<ICacheService, CacheService>();
```

One instance is shared throughout the application's lifetime.

Use singleton services carefully. They must be thread-safe and must not directly depend on scoped services.

### Comparison

| Lifetime  | Instance creation             |
| --------- | ----------------------------- |
| Transient | Every resolution              |
| Scoped    | Once per request scope        |
| Singleton | Once for application lifetime |

## 3.4 Registering Entity Framework Core

For a SQL Server database:

```csharp
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);
```

For PostgreSQL, the provider registration is different:

```csharp
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);
```

Use the provider that actually matches the database in your project.

`AddDbContext` registers the context with a scoped lifetime by default.

---

# 4. Configuration and appsettings.json

ASP.NET Core uses a configuration system that can combine settings from multiple sources.

Common sources include:

- `appsettings.json`
- `appsettings.Development.json`
- Environment variables
- Command-line arguments
- User Secrets during development

## 4.1 appsettings.json

Example:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=MyDatabase;..."
  },
  "Jwt": {
    "Issuer": "oocak-aspnet",
    "Audience": "oocak-client",
    "AccessKey": "development-secret",
    "AccessTokenExpirationMinutes": 15
  }
}
```

This file is convenient for non-secret configuration.

Do not commit production passwords, API keys, database credentials, or JWT signing secrets to Git.

## 4.2 Reading configuration

Inject `IConfiguration`:

```csharp
public class AuthService
{
    private readonly IConfiguration _config;

    public AuthService(IConfiguration config)
    {
        _config = config;
    }

    public void GenerateToken()
    {
        var issuer = _config["Jwt:Issuer"];
        var audience = _config["Jwt:Audience"];
        var key = _config["Jwt:AccessKey"];
    }
}
```

The colon accesses nested JSON properties.

For example:

```csharp
_config["Jwt:Issuer"]
```

reads:

```json
{
  "Jwt": {
    "Issuer": "oocak-aspnet"
  }
}
```

## 4.3 Environment variables

Environment variables can override configuration values.

For example:

```bash
export Jwt__AccessKey="your-production-secret"
```

The double underscore `__` represents a configuration hierarchy separator.

This allows production secrets to be supplied without putting them in the source code.

## 4.4 Options pattern

For larger applications, strongly typed configuration is often preferable.

```csharp
public class JwtSettings
{
    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public string AccessKey { get; set; } = string.Empty;
}
```

Registration:

```csharp
builder.Services.Configure<JwtSettings>(
    builder.Configuration.GetSection("Jwt")
);
```

Injection:

```csharp
using Microsoft.Extensions.Options;

public class AuthService
{
    private readonly JwtSettings _jwtSettings;

    public AuthService(IOptions<JwtSettings> options)
    {
        _jwtSettings = options.Value;
    }
}
```

This provides typed access to configuration rather than repeatedly reading string keys.

---

# 5. Entity Framework Core (Database)

Entity Framework Core (EF Core) is an Object-Relational Mapper (ORM).

It allows C# code to interact with relational databases without writing SQL for every operation.

## 5.1 Code-First approach

In Code-First development, you define your database entities and configurations in C#.

EF Core then generates database migrations based on those definitions.

The general workflow:

```text
C# Models
    |
    v
EF Core Configurations
    |
    v
Migration
    |
    v
Database Schema
```

## 5.2 Models (database entities)

Example `User.cs`:

```csharp
public class User
{
    public int Id { get; set; }

    public string Username { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    // Nullable because OAuth users may not have a local password.
    public string? Password { get; set; }

    public string Role { get; set; } = "user";
}
```

An entity represents a database record.

EF Core maps the properties to database columns.

## 5.3 Fluent API configurations

Instead of placing all database mapping rules inside the model, you can create separate configuration classes.

Example `UserConfiguration.cs`:

```csharp
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("users");

        builder.HasKey(u => u.Id);

        builder.Property(u => u.Username)
            .HasColumnName("username")
            .HasMaxLength(50)
            .IsRequired();

        builder.Property(u => u.Email)
            .HasColumnName("email")
            .HasMaxLength(255)
            .IsRequired();

        builder.Property(u => u.Password)
            .HasColumnName("password")
            .IsRequired(false);
    }
}
```

Fluent API provides explicit control over database mapping.

### Foreign keys and relationships

For example, if users belong to roles:

```csharp
builder.HasOne<Role>()
    .WithMany()
    .HasForeignKey(u => u.RoleId)
    .OnDelete(DeleteBehavior.Restrict);
```

This configures a relationship between the user and role.

Common delete behaviors:

| Behavior | Meaning                                                |
| -------- | ------------------------------------------------------ |
| Cascade  | Delete dependent records when the principal is deleted |
| Restrict | Prevent deletion when dependent records exist          |
| SetNull  | Set the foreign key to null                            |
| NoAction | Leave handling to database/provider behavior           |

Be careful with cascade deletion. It can unintentionally remove related records.

## 5.4 Database context

`AppDbContext.cs`:

```csharp
using Microsoft.EntityFrameworkCore;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users { get; set; }

    public DbSet<Comment> Comments { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.ApplyConfigurationsFromAssembly(
            typeof(AppDbContext).Assembly
        );
    }
}
```

`DbContext` represents a session with the database.

`DbSet<User>` represents the collection of users that can be queried and modified.

`ApplyConfigurationsFromAssembly` automatically discovers entity configurations in the assembly.

## 5.5 Common database queries

Find a user by email:

```csharp
var user = await _db.Users
    .FirstOrDefaultAsync(u => u.Email == email);
```

Find a user by primary key:

```csharp
var user = await _db.Users.FindAsync(id);
```

Add a new user:

```csharp
var user = new User
{
    Username = "Ozan",
    Email = "ozan@example.com"
};

_db.Users.Add(user);

await _db.SaveChangesAsync();
```

Update an existing user:

```csharp
var user = await _db.Users.FindAsync(id);

if (user == null)
    return;

user.Username = "UpdatedUsername";

await _db.SaveChangesAsync();
```

Delete a user:

```csharp
var user = await _db.Users.FindAsync(id);

if (user == null)
    return;

_db.Users.Remove(user);

await _db.SaveChangesAsync();
```

### Important: SaveChangesAsync()

EF Core tracks changes to entities.

Calling:

```csharp
user.Username = "NewName";
```

changes the tracked object in memory.

It does not immediately execute an update in the database.

You must call:

```csharp
await _db.SaveChangesAsync();
```

to persist the changes.

## 5.6 Migrations

A migration represents a change to the database schema.

Create a migration:

```bash
dotnet ef migrations add InitialCreate
```

Apply migrations:

```bash
dotnet ef database update
```

Create another migration after changing a model:

```bash
dotnet ef migrations add AddUserRole
```

Apply it:

```bash
dotnet ef database update
```

Useful commands:

```bash
dotnet ef migrations list
dotnet ef migrations remove
dotnet ef database update
```

Migrations should be reviewed before production deployment, particularly when they contain destructive schema changes.

---

# 6. Controllers and Routing

Controllers receive HTTP requests and return HTTP responses.

They are the HTTP boundary of the application.

## 6.1 Controller attributes

```csharp
[ApiController]
[Route("api/users")]
[Authorize]
public class UserController : ControllerBase
{
}
```

### `[ApiController]`

Enables API-specific behavior, including automatic model validation responses.

If a request DTO fails validation, ASP.NET Core can automatically return HTTP 400 before the controller action executes.

### `[Route("api/users")]`

Defines the controller's route prefix.

### `[Authorize]`

Requires an authenticated user for the controller's endpoints unless an action explicitly allows anonymous access.

## 6.2 HTTP methods

| Attribute      | HTTP method | Typical purpose             |
| -------------- | ----------- | --------------------------- |
| `[HttpGet]`    | GET         | Retrieve data               |
| `[HttpPost]`   | POST        | Create or submit data       |
| `[HttpPut]`    | PUT         | Replace a resource          |
| `[HttpPatch]`  | PATCH       | Partially update a resource |
| `[HttpDelete]` | DELETE      | Delete a resource           |

## 6.3 Example GET endpoint

```csharp
[HttpGet("{id}")]
public async Task<IActionResult> GetUser(int id)
{
    if (id <= 0)
        return BadRequest(new { message = "Invalid ID." });

    var user = await _userService.GetUserAsync(id);

    if (user == null)
        return NotFound(new { message = "User not found." });

    return Ok(user);
}
```

## 6.4 Example POST endpoint

```csharp
[HttpPost]
public async Task<IActionResult> CreateUser(
    [FromBody] CreateUserDto dto)
{
    var user = await _userService.CreateUserAsync(dto);

    return CreatedAtAction(
        nameof(GetUser),
        new { id = user.Id },
        user
    );
}
```

`[FromBody]` tells ASP.NET to deserialize the JSON request body into the DTO.

## 6.5 HTTP status codes

| Status | Meaning               |
| ------ | --------------------- |
| 200    | OK                    |
| 201    | Created               |
| 204    | No Content            |
| 400    | Bad Request           |
| 401    | Unauthorized          |
| 403    | Forbidden             |
| 404    | Not Found             |
| 409    | Conflict              |
| 410    | Gone                  |
| 429    | Too Many Requests     |
| 500    | Internal Server Error |

Use status codes consistently. For example, an invalid password-reset request should not automatically be treated as an authentication failure if the user is already authenticated.

## 6.6 Routing example from our project

```csharp
[ApiController]
[Route("api")]
public class PasswordController : ControllerBase
{
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword()
    {
        // Password recovery logic
        return Ok();
    }

    [HttpPost("verify-otp")]
    [Authorize]
    public async Task<IActionResult> VerifyOtp()
    {
        // OTP verification logic
        return Ok();
    }

    [HttpPatch("users/{userId}/password")]
    [Authorize]
    public async Task<IActionResult> UpdatePassword(string userId)
    {
        // Password update logic
        return Ok();
    }
}
```

The resulting endpoints are:

```text
POST  /api/forgot-password
POST  /api/verify-otp
PATCH /api/users/{userId}/password
```

The controller's route prefix and action attributes combine to form the final URL.

---

# 7. DTOs and Validation

DTO stands for Data Transfer Object.

DTOs define the data that an API accepts or returns.

They are important for security because they prevent exposing database entities directly.

## 7.1 Why use DTOs?

Imagine a registration endpoint that accepts a database entity directly.

```json
{
  "username": "Ozan",
  "email": "ozan@example.com",
  "password": "password123",
  "role": "admin"
}
```

If the application binds this directly to a user entity, a malicious client might attempt to assign themselves an administrator role.

This is a mass-assignment vulnerability.

Instead, define a DTO containing only the fields that registration is allowed to accept.

## 7.2 Register DTO

```csharp
using System.ComponentModel.DataAnnotations;

public class RegisterDto
{
    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MinLength(6)]
    public string Password { get; set; } = string.Empty;

    [Required]
    public string Username { get; set; } = string.Empty;
}
```

The client cannot assign the database role through this DTO.

The service should assign the default role:

```csharp
var user = new User
{
    Username = dto.Username,
    Email = dto.Email,
    Password = BCrypt.Net.BCrypt.HashPassword(dto.Password),
    Role = "user"
};
```

## 7.3 Validation attributes

Common validation attributes:

| Attribute                  | Purpose                  |
| -------------------------- | ------------------------ |
| `[Required]`               | Requires a value         |
| `[EmailAddress]`           | Validates email format   |
| `[MinLength(6)]`           | Requires minimum length  |
| `[MaxLength(50)]`          | Limits maximum length    |
| `[Range(1, 100)]`          | Restricts numeric values |
| `[RegularExpression(...)]` | Validates a pattern      |

Example:

```csharp
public class UpdatePasswordDto
{
    [Required]
    public string UserId { get; set; } = string.Empty;

    [Required]
    [MinLength(6)]
    public string NewPassword { get; set; } = string.Empty;

    [Required]
    [MinLength(6)]
    public string ConfirmPassword { get; set; } = string.Empty;

    public bool Otps { get; set; }
}
```

The `Otps` property is a boolean, matching the frontend's JSON boolean.

A non-nullable `bool` defaults to `false`, so `[Required]` is not useful for validating its presence. If you must distinguish between a missing value and explicit `false`, use `bool?` and validate it separately.

## 7.4 Automatic validation

Because the controller uses `[ApiController]`, invalid DTOs can result in an automatic HTTP 400 response.

For example, if `NewPassword` is missing or too short, ASP.NET can reject the request before executing the controller method.

This is important when debugging 400 responses.

A 400 does not necessarily mean the service returned an error. Model binding and automatic validation can produce it before the service is called.

---

# 8. Authentication and Authorization

Authentication and authorization are related but different concepts.

**Authentication:** Who are you?

**Authorization:** What are you allowed to do?

Our application uses JWT authentication and BCrypt password hashing.

## 8.1 Password hashing with BCrypt

Never store plaintext passwords.

Hash a password:

```csharp
string passwordHash =
    BCrypt.Net.BCrypt.HashPassword(password);
```

Verify a password:

```csharp
bool isValid =
    BCrypt.Net.BCrypt.Verify(password, user.Password);
```

BCrypt automatically manages salts and uses a configurable computational work factor.

Hashing is not encryption. You cannot decrypt a BCrypt password hash to recover the original password.

## 8.2 What is a JWT?

JWT stands for JSON Web Token.

A JWT commonly contains three sections:

```text
header.payload.signature
```

The payload contains claims about the authenticated identity.

For example:

```json
{
  "id": "1007",
  "role": "user",
  "iss": "oocak-aspnet",
  "aud": "oocak-client"
}
```

A JWT is typically signed, not encrypted.

Anyone holding a normal signed JWT can generally decode its header and payload. Never put passwords, secrets, or sensitive personal information inside JWT claims.

## 8.3 Generating a JWT

Example:

```csharp
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;

public string GenerateToken(User user)
{
    var claims = new[]
    {
        new Claim("id", user.Id.ToString()),
        new Claim("role", user.Role)
    };

    var secret = _config["Jwt:AccessKey"]
        ?? throw new InvalidOperationException("JWT key missing.");

    var key = new SymmetricSecurityKey(
        Encoding.UTF8.GetBytes(secret)
    );

    var credentials = new SigningCredentials(
        key,
        SecurityAlgorithms.HmacSha256
    );

    var token = new JwtSecurityToken(
        issuer: _config["Jwt:Issuer"],
        audience: _config["Jwt:Audience"],
        claims: claims,
        expires: DateTime.UtcNow.AddMinutes(15),
        signingCredentials: credentials
    );

    return new JwtSecurityTokenHandler().WriteToken(token);
}
```

The token is signed using HMAC-SHA256.

The receiving API validates the signature and token claims before accepting it.

## 8.4 JWT validation configuration

Register JWT bearer authentication:

```csharp
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters =
            new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = builder.Configuration["Jwt:Issuer"],

                ValidateAudience = true,
                ValidAudience = builder.Configuration["Jwt:Audience"],

                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(
                    Encoding.UTF8.GetBytes(
                        builder.Configuration["Jwt:AccessKey"]!
                    )
                ),

                ValidateLifetime = true,
                ClockSkew = TimeSpan.FromMinutes(1)
            };
    });
```

The API validates:

- Token signature
- Issuer
- Audience
- Expiration

Do not confuse successful JWT decoding with successful JWT validation.

## 8.5 Protecting routes

Require authentication:

```csharp
[Authorize]
[HttpGet("profile")]
public IActionResult GetProfile()
{
    return Ok();
}
```

Allow anonymous access:

```csharp
[AllowAnonymous]
[HttpPost("login")]
public IActionResult Login()
{
    return Ok();
}
```

## 8.6 Role-based authorization

You can protect administrator endpoints using roles or policies.

Example:

```csharp
[Authorize(Roles = "admin")]
[HttpDelete("{id}")]
public async Task<IActionResult> DeleteUser(int id)
{
    return Ok();
}
```

Or use a named policy.

Register the policy:

```csharp
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("admin_only", policy =>
        policy.RequireClaim("role", "admin"));
});
```

Use it:

```csharp
[Authorize(Policy = "admin_only")]
[HttpDelete("{id}")]
public async Task<IActionResult> DeleteUser(int id)
{
    return Ok();
}
```

A policy is useful when authorization requirements become more complex.

## 8.7 Reading JWT claims

Inside an authenticated controller:

```csharp
var userId = User.FindFirst("id")?.Value;

var role = User.FindFirst("role")?.Value;
```

Validate before parsing:

```csharp
if (!int.TryParse(userId, out int id))
{
    return Unauthorized();
}
```

Never assume a claim exists simply because an endpoint has `[Authorize]`.

## 8.8 Password recovery and OTP security

Our password recovery flow illustrates an important security distinction.

The frontend may receive:

```json
{
  "message": "OTP code is matching",
  "userId": "1007",
  "otps": true
}
```

It can then submit `otps: true` to the password-update endpoint.

However, a browser is controlled by the client. A user can manually submit:

```json
{
  "otps": true
}
```

without completing OTP verification.

Therefore, a boolean sent by the frontend is not proof of verification.

A stronger implementation works like this:

1. The server generates an OTP.
2. The server stores the OTP temporarily against the user.
3. The server validates the submitted OTP.
4. The server records successful verification in server-side state, or issues a short-lived, narrowly scoped reset credential.
5. The password-update endpoint validates that server-side state or credential.
6. The server updates the password and invalidates the reset state.

For a distributed production application, use a shared store such as Redis rather than relying on process-local memory.

Also, use a cryptographically secure OTP generator:

```csharp
using System.Security.Cryptography;

string otp = RandomNumberGenerator
    .GetInt32(100000, 1000000)
    .ToString();
```

`Random` is not appropriate for security-sensitive OTP generation.

---

# 9. Middleware

Middleware components process HTTP requests and responses.

They form a pipeline.

In `Program.cs`:

```csharp
var app = builder.Build();

app.UseCors("AllowFrontend");

app.UseRateLimiter();

app.UseAuthentication();

app.UseAuthorization();

app.MapControllers();

app.Run();
```

## 9.1 What happens in the pipeline?

### CORS

```csharp
app.UseCors("AllowFrontend");
```

Cross-Origin Resource Sharing controls whether a browser frontend hosted on another origin can access the API.

Example:

```csharp
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy
            .WithOrigins("http://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});
```

For production, replace the development origin with the actual frontend origin.

CORS is a browser access policy, not an authentication or API security mechanism.

### Rate limiting

```csharp
app.UseRateLimiter();
```

Rate limiting restricts how frequently clients can call endpoints.

Example:

```csharp
builder.Services.AddRateLimiter(options =>
{
    options.AddFixedWindowLimiter("IpLimit", limiter =>
    {
        limiter.PermitLimit = 10;
        limiter.Window = TimeSpan.FromMinutes(1);
        limiter.QueueLimit = 0;
    });
});
```

Apply it to an endpoint:

```csharp
[EnableRateLimiting("IpLimit")]
[HttpPost("forgot-password")]
public async Task<IActionResult> ForgotPassword()
{
    return Ok();
}
```

The exact limiter configuration should reflect the endpoint's risk and expected traffic.

For sensitive endpoints, consider separate limits for login, OTP verification, and password recovery.

### Authentication

```csharp
app.UseAuthentication();
```

Authentication validates the credentials supplied with the request, such as a JWT bearer token.

It establishes the authenticated identity in `HttpContext.User`.

### Authorization

```csharp
app.UseAuthorization();
```

Authorization evaluates whether the authenticated identity is allowed to access the requested resource.

For example, a valid user JWT does not automatically mean the user is an administrator.

### MapControllers

```csharp
app.MapControllers();
```

Maps controller routes to HTTP endpoints.

## 9.2 Middleware order matters

A useful simplified order is:

```text
Request
   |
   v
CORS
   |
   v
Rate Limiting
   |
   v
Authentication
   |
   v
Authorization
   |
   v
Controller
   |
   v
Service
   |
   v
Database
```

The exact pipeline can vary depending on features such as exception handling, HTTPS redirection, static files, and endpoint-specific rate limiting.

A typical production pipeline also includes:

```csharp
app.UseExceptionHandler("/error");

app.UseHttpsRedirection();

app.UseCors("AllowFrontend");

app.UseRateLimiter();

app.UseAuthentication();

app.UseAuthorization();

app.MapControllers();
```

Use HTTPS in production. Never send bearer tokens over unencrypted HTTP on an untrusted network.

---

# 10. Third-Party Libraries Used

These are the major libraries and frameworks relevant to our project.

| Package                                       | Purpose                                    |
| --------------------------------------------- | ------------------------------------------ |
| Microsoft.EntityFrameworkCore                 | ORM framework                              |
| Microsoft.EntityFrameworkCore.SqlServer       | SQL Server provider                        |
| Npgsql.EntityFrameworkCore.PostgreSQL         | PostgreSQL provider                        |
| Microsoft.AspNetCore.Authentication.JwtBearer | JWT authentication                         |
| BCrypt.Net-Next                               | Password hashing                           |
| MailKit                                       | Email delivery                             |
| System.IdentityModel.Tokens.Jwt               | JWT creation and handling                  |
| Microsoft.Extensions.Caching.Memory           | In-memory caching                          |
| Microsoft.EntityFrameworkCore.Design          | EF Core migrations and design-time tooling |

You do not necessarily need every provider package. Install the provider that matches the database you are using.

## 10.1 Installing packages

Example:

```bash
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer

dotnet add package BCrypt.Net-Next

dotnet add package Microsoft.EntityFrameworkCore.Design

dotnet add package Microsoft.Extensions.Caching.Memory

dotnet add package MailKit
```

For SQL Server:

```bash
dotnet add package Microsoft.EntityFrameworkCore.SqlServer
```

For PostgreSQL:

```bash
dotnet add package Npgsql.EntityFrameworkCore.PostgreSQL
```

Check package compatibility with your target .NET version before installing or upgrading.

---

# 11. Putting Everything Together: A Complete Request Example

Let's connect the concepts using a user profile endpoint.

## 11.1 DTO

```csharp
public class UpdateProfileDto
{
    [Required]
    [MinLength(2)]
    public string Username { get; set; } = string.Empty;
}
```

## 11.2 Interface

```csharp
public interface IUserService
{
    Task<(bool Success, string? Error)> UpdateUsernameAsync(
        int userId,
        string username
    );
}
```

## 11.3 Service implementation

```csharp
public class UserService : IUserService
{
    private readonly AppDbContext _db;

    public UserService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<(bool Success, string? Error)> UpdateUsernameAsync(
        int userId,
        string username)
    {
        if (string.IsNullOrWhiteSpace(username))
            return (false, "Username is required.");

        var user = await _db.Users.FindAsync(userId);

        if (user == null)
            return (false, "User not found.");

        user.Username = username;

        await _db.SaveChangesAsync();

        return (true, null);
    }
}
```

## 11.4 Controller

```csharp
[ApiController]
[Route("api/users")]
[Authorize]
public class UserController : ControllerBase
{
    private readonly IUserService _userService;

    public UserController(IUserService userService)
    {
        _userService = userService;
    }

    [HttpPatch("profile")]
    public async Task<IActionResult> UpdateProfile(
        [FromBody] UpdateProfileDto dto)
    {
        var userIdClaim = User.FindFirst("id")?.Value;

        if (!int.TryParse(userIdClaim, out int userId))
            return Unauthorized();

        var (success, error) =
            await _userService.UpdateUsernameAsync(
                userId,
                dto.Username
            );

        if (!success)
            return BadRequest(new { message = error });

        return Ok(new { message = "Profile updated successfully." });
    }
}
```

## 11.5 Program.cs registration

```csharp
builder.Services.AddScoped<IUserService, UserService>();
```

The request now travels through the complete architecture:

```text
React
  |
  | PATCH /api/users/profile
  v
UserController
  |
  | Validates request and extracts JWT identity
  v
IUserService
  |
  v
UserService
  |
  | Finds and updates user
  v
AppDbContext
  |
  v
Database
  |
  v
HTTP 200 response
```

Notice that the controller uses the authenticated user's ID from the JWT rather than trusting a user ID supplied by the browser.

That is an important authorization practice.

---

# 12. Debugging and Development Workflow

A backend developer should understand how to diagnose failures at each layer.

## 12.1 Build the application

```bash
dotnet build
```

This checks compilation, type compatibility, and project references.

## 12.2 Run the application

```bash
dotnet run
```

Or:

```bash
dotnet watch run
```

`dotnet watch` monitors changes and can automatically rebuild or restart the application during development.

## 12.3 Inspect HTTP responses

Use curl:

```bash
curl -i http://localhost:3000/api/users
```

For an authenticated endpoint:

```bash
curl -i \
  -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:3000/api/profile
```

For a JSON request:

```bash
curl -i -X PATCH \
  http://localhost:3000/api/users/1007/password \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "userId": "1007",
    "newPassword": "NewPassword123",
    "confirmPassword": "NewPassword123",
    "otps": true
  }'
```

## 12.4 Understand where errors originate

An HTTP 400 can come from several places:

1. JSON deserialization or model binding.
2. DTO validation through `[ApiController]`.
3. Controller-level validation.
4. A service returning `Success = false`.
5. Explicit `BadRequest()` responses.

A 401 usually indicates an authentication problem.

A 403 usually indicates an authorization problem.

A 404 can mean either that the route does not exist or that the requested resource was not found.

A 500 indicates an unhandled server-side failure or an exception translated into an internal server error.

When debugging, inspect:

- Browser Network tab
- HTTP status code
- Response JSON
- ASP.NET terminal output
- Controller execution
- Service execution
- Database results

Do not assume that every HTTP error originates in the service.

---

# 13. Node.js to ASP.NET Core: Concept Mapping

This is particularly useful when migrating an existing Express application.

| Node.js / Express        | ASP.NET Core                          |
| ------------------------ | ------------------------------------- |
| Express Router           | Controller                            |
| `router.get()`           | `[HttpGet]`                           |
| `router.post()`          | `[HttpPost]`                          |
| `req.body`               | DTO with `[FromBody]`                 |
| `req.params.id`          | Route parameter                       |
| `req.query`              | `[FromQuery]`                         |
| `req.userId`             | JWT claim / `HttpContext.User`        |
| `res.status(200).json()` | `Ok()`                                |
| `res.status(400).json()` | `BadRequest()`                        |
| Middleware               | ASP.NET middleware / filters          |
| Service module           | Service class                         |
| `require()` dependency   | Dependency injection                  |
| `process.env`            | Configuration / environment variables |
| Prisma / Sequelize       | Entity Framework Core                 |
| `async/await`            | `async/await`                         |
| Zod / Joi                | Data Annotations / custom validation  |
| `bcrypt`                 | BCrypt.Net-Next                       |
| Nodemailer               | MailKit                               |
| `jsonwebtoken`           | System.IdentityModel.Tokens.Jwt       |
| In-memory object/cache   | IMemoryCache                          |

The important point is that the concepts are similar, but the framework's execution model and conventions are different.

---

# 14. Important Production Considerations

Before treating an authentication API as production-ready, review these areas.

## Authentication

- Use strong JWT signing keys.
- Validate issuer, audience, signature, and expiration.
- Use HTTPS.
- Keep access tokens short-lived.
- Design refresh-token rotation and revocation carefully.
- Separate password-reset credentials from ordinary access tokens.

## Authorization

- Never trust a user ID supplied by the frontend without checking ownership.
- Enforce resource-level authorization, not just role checks.
- Protect administrative endpoints.
- Do not treat a client-supplied `otps: true` as proof of OTP verification.

## Database

- Use parameterized queries; EF Core LINQ normally handles this.
- Add appropriate indexes.
- Validate uniqueness constraints such as email addresses.
- Use migrations carefully.
- Avoid logging passwords, tokens, or OTPs.

## API

- Validate incoming DTOs.
- Use appropriate HTTP status codes.
- Apply rate limits to sensitive endpoints.
- Return consistent error responses.
- Add structured logging and centralized exception handling.

## Deployment

- Keep production secrets outside source control.
- Use HTTPS.
- Configure production CORS origins.
- Monitor application errors.
- Back up the database.
- Use shared cache infrastructure if the application runs across multiple instances.

---

# 15. Final Mental Model

The most important thing to understand is how all the pieces work together.

**Program.cs** configures the application and registers dependencies.

**Middleware** processes incoming HTTP requests.

**Controllers** receive requests, validate input, and return HTTP responses.

**DTOs** define the API contract.

**Services** implement application logic.

**Models** represent database entities.

**Entity Framework Core** translates LINQ operations into database queries.

**AppDbContext** tracks and manages database operations.

**Dependency Injection** connects the components without tightly coupling them.

**JWT authentication** establishes the identity of the caller.

**Authorization** determines what that identity can access.

Once these responsibilities are clear, ASP.NET Core becomes much easier to understand, especially when coming from Express, TypeScript, React, and Node.js.

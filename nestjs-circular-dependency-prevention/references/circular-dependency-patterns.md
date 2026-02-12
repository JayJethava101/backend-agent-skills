# Circular Dependency Patterns & Solutions — Detailed Reference

## Table of Contents

1. [Detecting Circular Dependencies](#1-detecting-circular-dependencies)
2. [Strategy 1: Extract Shared Module — Full Examples](#2-strategy-1-extract-shared-module)
3. [Strategy 2: Event-Based Decoupling — Full Examples](#3-strategy-2-event-based-decoupling)
4. [Strategy 3: forwardRef — Complete Checklist](#4-strategy-3-forwardref-complete-checklist)
5. [Strategy 4: Module Restructuring Patterns](#5-strategy-4-module-restructuring-patterns)
6. [Mongoose Schema Sharing Without Circular Deps](#6-mongoose-schema-sharing-without-circular-deps)
7. [Common Multi-Module Circular Chains](#7-common-multi-module-circular-chains)
8. [Verification & Debugging](#8-verification--debugging)

---

## 1. Detecting Circular Dependencies

### Error Messages That Indicate Circular Dependencies

```
Nest cannot create the <ModuleName> instance.
The module at index [X] of the <ParentModule> "imports" array is undefined.

A circular dependency between modules was detected.
<ModuleA> -> <ModuleB> -> <ModuleA>

Nest can't resolve dependencies of the <ServiceName> (?). 
Please make sure that the argument <DependencyToken> at index [X] is available.
```

### Manual Detection: Trace the Import Graph

Before adding an import, trace the full chain:

```
You want: ModuleA imports ModuleB
Check:    Does ModuleB → ... → ModuleA exist?

Example trace:
  AuthModule imports UsersModule
  UsersModule imports → MailsModule (no cycle)
  UsersModule imports → AuthModule ← CIRCULAR!
```

### Automated Detection at Build Time

Add this to the NestJS bootstrap to detect circular deps early:

```typescript
// main.ts
async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'debug'], // debug shows circular dep warnings
  });
  await app.listen(3000);
}
```

NestJS logs circular dependency warnings at the `debug` level during module initialization.

---

## 2. Strategy 1: Extract Shared Module

### Pattern: Auth ↔ Users Circular Dependency

**Problem:**
```typescript
// auth.service.ts needs to look up users
// user.service.ts needs to hash passwords / validate tokens
// → AuthModule ↔ UsersModule circular dependency
```

**Solution: Extract SharedAuthModule**

```typescript
// shared-auth/shared-auth.module.ts
@Module({
  providers: [PasswordHashService, TokenValidationService],
  exports: [PasswordHashService, TokenValidationService],
})
export class SharedAuthModule {}

// shared-auth/password-hash.service.ts
@Injectable()
export class PasswordHashService {
  async hash(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  }

  async compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}

// shared-auth/token-validation.service.ts
@Injectable()
export class TokenValidationService {
  constructor(private jwtService: JwtService) {}

  validateToken(token: string) {
    return this.jwtService.verify(token);
  }
}

// auth.module.ts — imports shared, no need to import UsersModule for password hashing
@Module({
  imports: [SharedAuthModule, UsersModule], // One-directional
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}

// users.module.ts — imports shared, no need to import AuthModule
@Module({
  imports: [SharedAuthModule], // No AuthModule import needed
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
```

### Pattern: Job ↔ Url Status Updates

**Problem:**
```typescript
// JobService creates jobs for URLs, needs UrlService
// UrlService updates status after job completion, needs JobService
```

**Solution: Extract JobResultModule**

```typescript
@Module({
  providers: [JobResultService],
  exports: [JobResultService],
})
export class JobResultModule {}

// JobResultService holds shared state/logic both services need
@Injectable()
export class JobResultService {
  async getJobResult(jobId: string) { /* ... */ }
  async saveJobResult(jobId: string, result: any) { /* ... */ }
}
```

---

## 3. Strategy 2: Event-Based Decoupling

### Setup: Install and Configure EventEmitter2

```bash
npm install @nestjs/event-emitter
```

```typescript
// app.module.ts
import { EventEmitterModule } from '@nestjs/event-emitter';

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    // ... other modules
  ],
})
export class AppModule {}
```

### Pattern: Job Completion → URL Status Update

```typescript
// events/job-completed.event.ts
export class JobCompletedEvent {
  constructor(
    public readonly jobId: string,
    public readonly urlId: string,
    public readonly result: any,
  ) {}
}

// job.service.ts — emits event, no UrlService dependency
@Injectable()
export class JobService {
  constructor(private eventEmitter: EventEmitter2) {}

  async completeJob(jobId: string) {
    const job = await this.jobModel.findByIdAndUpdate(jobId, { status: 'completed' });
    this.eventEmitter.emit('job.completed', new JobCompletedEvent(jobId, job.urlId, job.result));
    return job;
  }
}

// url.listener.ts — listens for event, no JobService dependency
@Injectable()
export class UrlEventListener {
  constructor(private urlService: UrlService) {}

  @OnEvent('job.completed')
  async handleJobCompleted(event: JobCompletedEvent) {
    await this.urlService.updateStatus(event.urlId, 'processed', event.result);
  }
}

// url.module.ts — no JobModule import needed
@Module({
  providers: [UrlService, UrlEventListener],
  exports: [UrlService],
})
export class UrlModule {}
```

### When to Use Events vs Direct Calls

| Scenario | Use Events | Use Direct Injection |
|---|---|---|
| Notifications/side-effects | ✅ | ❌ |
| Logging/auditing after action | ✅ | ❌ |
| Cache invalidation | ✅ | ❌ |
| Data validation before save | ❌ | ✅ |
| Transaction-dependent operations | ❌ | ✅ |
| Return value needed from the call | ❌ | ✅ |

---

## 4. Strategy 3: forwardRef Complete Checklist

Use `forwardRef` ONLY when strategies 1 and 2 are not viable. Always apply ALL items on this checklist.

### Checklist

- [ ] `forwardRef` applied at the **module imports** level on BOTH modules
- [ ] `forwardRef` applied at the **service injection** level on BOTH services
- [ ] `@Inject(forwardRef(() => ServiceName))` decorator used (not just constructor type)
- [ ] Injected service is accessed ONLY in method bodies (never in constructor, never in property initializers)
- [ ] Both modules `export` the service that the other module needs
- [ ] No synchronous access to the forward-referenced service during initialization

### Complete Example

```typescript
// ---- Module Level ----

// workspace.module.ts
@Module({
  imports: [
    forwardRef(() => SsoModule),       // ← forwardRef HERE
    MongooseModule.forFeature([...]),
  ],
  providers: [WorkspaceService],
  exports: [WorkspaceService],          // ← MUST export
})
export class WorkspaceModule {}

// sso.module.ts
@Module({
  imports: [
    forwardRef(() => WorkspaceModule),  // ← forwardRef HERE too
    MongooseModule.forFeature([...]),
  ],
  providers: [SsoService],
  exports: [SsoService],               // ← MUST export
})
export class SsoModule {}

// ---- Service Level ----

// workspace.service.ts
@Injectable()
export class WorkspaceService {
  constructor(
    @Inject(forwardRef(() => SsoService))  // ← forwardRef + @Inject
    private ssoService: SsoService,
  ) {}

  // ✅ Access ssoService only in methods
  async getWorkspaceWithSso(id: string) {
    return this.ssoService.findByWorkspace(id);
  }
}

// sso.service.ts
@Injectable()
export class SsoService {
  constructor(
    @Inject(forwardRef(() => WorkspaceService))  // ← forwardRef + @Inject
    private workspaceService: WorkspaceService,
  ) {}

  async findByWorkspace(workspaceId: string) {
    const workspace = await this.workspaceService.findById(workspaceId);
    // ...
  }
}
```

### Common forwardRef Mistakes

```typescript
// ❌ WRONG: forwardRef on only one side
@Module({ imports: [forwardRef(() => ModuleB)] })
export class ModuleA {}

@Module({ imports: [ModuleA] })  // ← Missing forwardRef!
export class ModuleB {}

// ❌ WRONG: Missing @Inject decorator
constructor(private serviceB: ServiceB) {}  // Won't resolve!

// ✅ CORRECT:
constructor(
  @Inject(forwardRef(() => ServiceB))
  private serviceB: ServiceB,
) {}

// ❌ WRONG: Accessing forwardRef'd service in constructor
constructor(
  @Inject(forwardRef(() => ServiceB))
  private serviceB: ServiceB,
) {
  this.data = this.serviceB.getData(); // CRASH — serviceB is undefined here
}

// ✅ CORRECT: Access only in methods
async getData() {
  return this.serviceB.getData(); // Safe — resolved by now
}

// ❌ WRONG: Forgot to export the service
@Module({
  imports: [forwardRef(() => ModuleA)],
  providers: [ServiceB],
  // exports: [ServiceB]  ← MISSING — ModuleA can't access ServiceB
})
export class ModuleB {}
```

---

## 5. Strategy 4: Module Restructuring Patterns

### Merge Tightly Coupled Modules

When 3+ modules form a circular chain within the same domain, merge them:

```typescript
// BEFORE: JobModule ↔ ScheduleModule ↔ UrlModule (3-way circular)
// All three deal with "workflow processing"

// AFTER: Single WorkflowModule
@Module({
  imports: [MongooseModule.forFeature([
    { name: Job.name, schema: JobSchema },
    { name: Schedule.name, schema: ScheduleSchema },
    { name: Url.name, schema: UrlSchema },
  ])],
  providers: [JobService, ScheduleService, UrlProcessingService],
  exports: [JobService, ScheduleService, UrlProcessingService],
})
export class WorkflowModule {}
```

### Split a Hub Module

When one module is imported by many others causing a star-shaped dependency:

```typescript
// BEFORE: AuthModule imported by 6+ modules, causing forwardRef everywhere

// AFTER: Split AuthModule into focused sub-modules
@Module({
  providers: [JwtStrategy, JwtAuthGuard],
  exports: [JwtStrategy, JwtAuthGuard],
})
export class AuthGuardsModule {}  // No external deps — safe to import anywhere

@Module({
  imports: [UsersModule, AuthGuardsModule],
  providers: [AuthService, LoginService],
  exports: [AuthService],
})
export class AuthModule {}  // Smaller dep surface
```

---

## 6. Mongoose Schema Sharing Without Circular Deps

### Anti-Pattern: Duplicating Schema Registration

```typescript
// ❌ WRONG: Both modules register the same schema
@Module({
  imports: [MongooseModule.forFeature([{ name: User.name, schema: UserSchema }])],
})
export class AuthModule {}

@Module({
  imports: [MongooseModule.forFeature([{ name: User.name, schema: UserSchema }])],
})
export class JobModule {}
// Creates hidden coupling — both know about User schema internals
```

### Correct Pattern: Import the Owning Module

```typescript
// ✅ CORRECT: UsersModule owns the User schema and exports it
@Module({
  imports: [MongooseModule.forFeature([{ name: User.name, schema: UserSchema }])],
  providers: [UsersService],
  exports: [UsersService, MongooseModule],  // ← Export MongooseModule to share models
})
export class UsersModule {}

// Other modules import UsersModule to access User model
@Module({
  imports: [UsersModule],  // Gets access to User model via exported MongooseModule
  providers: [JobService],
})
export class JobModule {}
```

### When You Need Only the Model (Not the Service)

Create a dedicated schema module:

```typescript
@Module({
  imports: [MongooseModule.forFeature([
    { name: User.name, schema: UserSchema },
    { name: Workspace.name, schema: WorkspaceSchema },
  ])],
  exports: [MongooseModule],
})
export class DatabaseModelsModule {}

// Any module can import DatabaseModelsModule without circular risk
```

---

## 7. Common Multi-Module Circular Chains

### Triangle Pattern: A → B → C → A

```
AuthModule → UsersModule → SsoModule → AuthModule
```

**Resolution:** Identify which edge is weakest (least necessary). Usually one module only needs a small piece of functionality — extract that piece into a shared module or use events.

### Star Pattern: Many → One → Many

```
WorkspaceModule ─┐
ProjectModule   ─┼→ AuthModule ──→ UsersModule ──→ AuthModule
JobModule       ─┘
```

**Resolution:** Split the hub (AuthModule) into guards-only module (no deps) and auth-logic module (focused deps).

### Chain Pattern: A ↔ B ↔ C ↔ D

```
JobModule ↔ ScheduleModule ↔ UrlModule ↔ ProjectModule
```

**Resolution:** Consider merging the chain into a single domain module, or use events to decouple non-critical connections.

---

## 8. Verification & Debugging

### Verify No Circular Dependencies at Runtime

```typescript
// Enable debug logging temporarily
const app = await NestFactory.create(AppModule, {
  logger: ['debug'],
});
// Look for: "Nest detected that <ModuleName> depends on <OtherModule>" warnings
```

### Verify with Dependency Graph

```bash
# Use NestJS CLI to generate a dependency graph
npx nest info
```

### Quick Sanity Check After Adding an Import

After adding `imports: [NewModule]` to any module, mentally trace:

1. Does `NewModule` import this module (directly)?
2. Does `NewModule` import any module that imports this module (transitively)?
3. If yes to either → apply a resolution strategy BEFORE running the application.

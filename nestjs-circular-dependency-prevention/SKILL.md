---
name: nestjs-circular-dependency-prevention
description: Prevent and resolve circular dependencies in NestJS backend applications. Use when importing modules, injecting services, creating new modules/services, or refactoring NestJS module dependencies. Triggers on any NestJS module import, provider injection, forwardRef usage, or when encountering "Nest cannot create the module instance" / "A circular dependency" errors. Apply this skill BEFORE writing any module imports or service injections to avoid circular dependency errors entirely.
---

# NestJS Circular Dependency Prevention

## Overview

Prevent circular dependencies in NestJS applications by analyzing module/service dependency graphs before writing imports. This skill eliminates the multi-iteration fix cycle caused by blindly importing modules without checking for circular chains.

## Pre-Import Checklist

Before adding ANY module import or service injection in NestJS, complete these steps:

1. **Map the dependency chain** — Trace the full import path: Does ModuleA already depend (directly or transitively) on the module you're about to import?
2. **Check for bidirectional imports** — If ModuleA imports ModuleB, does ModuleB (or any of its imports) already import ModuleA?
3. **Choose the right resolution strategy** — If circular, apply the appropriate pattern from the decision tree below.

## Decision Tree: Resolving Circular Dependencies

```
Need to inject ServiceB into ServiceA?
│
├─ Does ModuleB already import ModuleA (directly or transitively)?
│  │
│  ├─ YES → Circular dependency detected. Choose a strategy:
│  │  │
│  │  ├─ Can you extract shared logic into a new module?
│  │  │  ├─ YES → Strategy 1: Extract Shared Module
│  │  │  └─ NO ↓
│  │  │
│  │  ├─ Is the dependency only needed for a few methods?
│  │  │  ├─ YES → Strategy 2: Use Events (EventEmitter2)
│  │  │  └─ NO ↓
│  │  │
│  │  ├─ Is this a tightly coupled domain where services MUST cross-reference?
│  │  │  ├─ YES → Strategy 3: forwardRef (last resort)
│  │  │  └─ NO → Strategy 4: Restructure module boundaries
│  │  │
│  └─ NO → Safe to import directly. Proceed normally.
```

## Resolution Strategies (Ranked by Preference)

### Strategy 1: Extract Shared Module (PREFERRED)

Move shared logic into a dedicated module that both modules import.

```typescript
// BEFORE: AuthModule ↔ UsersModule (circular)
// AuthService needs UserService, UserService needs AuthService

// AFTER: Extract shared logic
// shared-auth/
@Module({
  providers: [PasswordHashService, TokenValidationService],
  exports: [PasswordHashService, TokenValidationService],
})
export class SharedAuthModule {}

// AuthModule imports SharedAuthModule (no circular)
// UsersModule imports SharedAuthModule (no circular)
```

### Strategy 2: Use Event-Based Decoupling (RECOMMENDED)

Replace direct service calls with events when the dependency is for side-effects (notifications, logging, cache invalidation).

```typescript
// BEFORE: JobService injects UrlService to update URL status
// UrlService injects JobService to create jobs → CIRCULAR

// AFTER: Event-based
// job.service.ts
@Injectable()
export class JobService {
  constructor(private eventEmitter: EventEmitter2) {}

  async completeJob(jobId: string) {
    const job = await this.processJob(jobId);
    this.eventEmitter.emit('job.completed', { jobId, result: job.result });
  }
}

// url.listener.ts
@Injectable()
export class UrlListener {
  @OnEvent('job.completed')
  handleJobCompleted(payload: { jobId: string; result: any }) {
    // Update URL status without importing JobModule
  }
}
```

### Strategy 3: forwardRef (LAST RESORT)

Use ONLY when strategies 1-2 are not feasible. Apply at BOTH module and service level.

```typescript
// Module level — BOTH modules must use forwardRef
@Module({
  imports: [forwardRef(() => UsersModule)],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}

@Module({
  imports: [forwardRef(() => AuthModule)],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}

// Service level — BOTH services must use @Inject(forwardRef(...))
@Injectable()
export class AuthService {
  constructor(
    @Inject(forwardRef(() => UsersService))
    private usersService: UsersService,
  ) {}
}

@Injectable()
export class UsersService {
  constructor(
    @Inject(forwardRef(() => AuthService))
    private authService: AuthService,
  ) {}
}
```

**Critical forwardRef rules:**
- Apply `forwardRef` at BOTH the `@Module` imports AND the `@Inject()` decorator — missing either side causes runtime errors
- Never use `forwardRef` one-directionally — if ModuleA uses `forwardRef(() => ModuleB)`, then ModuleB MUST also use `forwardRef(() => ModuleA)`
- Access injected services only in method bodies, never in constructor logic or property initializers

### Strategy 4: Restructure Module Boundaries

Merge tightly coupled modules or split them differently.

```typescript
// BEFORE: JobModule ↔ ScheduleModule ↔ UrlModule (3-way circular)

// AFTER: Merge into a single WorkflowModule
@Module({
  providers: [JobService, ScheduleService, UrlProcessingService],
  exports: [JobService, ScheduleService, UrlProcessingService],
})
export class WorkflowModule {}
```

## Common Anti-Patterns to Avoid

| Anti-Pattern | Why It's Bad | Fix |
|---|---|---|
| Defensive `forwardRef` when no cycle exists | Adds complexity, hides architecture issues | Remove unnecessary `forwardRef`, import directly |
| Registering same Mongoose schema in multiple modules | Creates hidden coupling, bypasses module exports | Import the owning module and use its exported model |
| One-sided `forwardRef` (only on one module) | Runtime crash: "Cannot read properties of undefined" | Apply `forwardRef` on BOTH sides |
| Hub module that everything depends on | Single point of failure, forces `forwardRef` everywhere | Extract focused sub-modules |

## References

- **Detailed patterns and examples**: See [references/circular-dependency-patterns.md](references/circular-dependency-patterns.md) for comprehensive code examples, Mongoose schema sharing patterns, and advanced resolution techniques

# Architecture and system models

## Context

```mermaid
flowchart LR
  Learner -->|Text input and desktop actions| Tori
  Windows -->|Input layouts and composition| Tori
  Tori -->|Files and clipboard| Windows
  Tori -->|Study data| SQLite[(Local SQLite)]
  Tori -->|PNG and JSON files| Learner
  Teacher -->|Reviews evidence and exported card| Learner
```

## Use cases

```mermaid
flowchart LR
  Learner --> Setup[Calibrate and select profile]
  Learner --> Practice[Practice or take a test]
  Practice --> Result[Inspect result]
  Result --> Retry[Replay or practice mistakes]
  Result --> Export[Export PNG]
  Learner --> Progress[Inspect progress and milestones]
  Learner --> Library[Read or import text]
  Library --> Issue[Copy text issue details]
  Learner --> Backup[Back up or restore local data]
```

## Components and deployment

```mermaid
flowchart LR
  subgraph Host[Windows desktop]
    R[Chromium renderer and React] --> E[Framework-independent typing engine]
    R --> C[Bundled lessons, maps, fonts and passages]
    R --> P[Sandboxed preload]
    P --> M[Electron main and IPC validation]
    M --> DB[(SQLite user data)]
    M --> N[Native dialogs and clipboard]
    NSIS[Offline NSIS installer] --> R
  end
```

The typing engine runs beside React and has no Electron dependency. Physical key codes provide hints. Native text input provides scored text. Main controls browser creation and permissions, schema validation, final session saves, and filesystem actions. The renderer can invoke only the typed methods in `src/preload/index.ts`. Main checks the sender frame and each input at the IPC boundary.

## Database relationships

```mermaid
erDiagram
  PROFILES ||--o{ RESULTS : owns
  PROFILES ||--o{ TEXTS : owns
  PROFILES ||--o{ MILESTONES : earns
  PROFILES {
    text id PK
    json data
  }
  RESULTS {
    text id PK
    text profile_id FK
    text language
    json data
  }
  TEXTS {
    text id PK
    text profile_id FK
    json data
  }
  MILESTONES {
    text profile_id FK
    text language
    text id
    text date
  }
  SETTINGS {
    text key PK
    text value
  }
```

The milestone primary key comprises profile ID, practice language and milestone ID. Settings hold the active profile selection.

## Session state machine

```mermaid
stateDiagram-v2
  [*] --> Ready
  Ready --> Active: First scored input
  Ready --> Finished: Finish
  Active --> Paused: Pause, focus loss or sleep
  Paused --> Active: Resume
  Active --> Finished: Timeout, target, passage or Finish
  Paused --> Finished: Finish
  Finished --> Ready: Replay
```

## Finish and restore sequences

```mermaid
sequenceDiagram
  participant R as Renderer
  participant E as Typing engine
  participant M as Electron main
  participant D as SQLite
  R->>E: Finish or end condition
  E-->>R: Frozen summary
  R->>M: Save summary via preload
  M->>M: Validate schema
  M->>D: Insert result and milestones in transaction
  D-->>M: Commit or retry-safe existing ID
  M-->>R: Return save status
```

```mermaid
sequenceDiagram
  participant L as Learner
  participant M as Electron main
  participant F as Local file
  participant D as SQLite
  L->>M: Restore backup
  M->>F: Read bounded UTF-8 JSON
  M->>M: Check version and record schema
  M->>L: Confirm replacement
  M->>M: Check IDs and references
  M->>D: Replace profiles and children transactionally
  D-->>M: Commit
  M-->>L: Refreshed profile and results
```

One design tradeoff is the separation of physical keys and committed text. A key-code-only scorer is simple but cannot identify what Shift, a different layout or a composition committed. Native text keeps this distinction at the cost of selection and composition handling in the renderer.

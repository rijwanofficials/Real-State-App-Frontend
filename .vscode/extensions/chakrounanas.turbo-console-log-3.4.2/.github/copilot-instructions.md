# Turbo Console Log - AI Coding Assistant Instructions

## Overview

Turbo Console Log is a VS Code extension (~2M users) that automates inserting debug console.log statements. The codebase uses advanced AST parsing, multiple testing frameworks, and a sophisticated plugin architecture.

## Architecture & Core Concepts

### Main Components

- **Extension Entry** (`src/extension.ts`): Command registration, Pro bundle management, UI initialization
- **Debug Message System** (`src/debug-message/`): Language-agnostic interface with JS implementation
- **Commands** (`src/commands/`): Five main features: insert, comment, uncomment, delete, correct logs
- **Entities** (`src/entities/`): TypeScript types and enums (LogMessageType, ExtensionProperties, etc.)
- **Line Processing** (`src/line-code-processing/`): AST parsing and code pattern detection

### Debug Message Flow

1. **Selection Analysis**: Extract variable from cursor/selection (`displayLogMessage.ts`)
2. **Log Message Detection**: Identify code pattern using `logMessage()` → returns `LogMessage` with metadata
3. **Line Calculation**: Determine insertion point using `line()` → considers context (function blocks, ternary, etc.)
4. **Content Generation**: Create log string using `msg()` → orchestrates prefix, file info, quotes
5. **Insertion**: Apply via VS Code TextEditorEdit API

### Log Message Types (Critical Enum)

```typescript
enum LogMessageType {
  PrimitiveAssignment, ArrayAssignment, ObjectLiteral,
  FunctionParameter, FunctionCallAssignment, Ternary,
  BinaryExpression, TemplateString, WithinReturnStatement, etc.
}
```

Each type has specialized line calculation and content generation logic.

## Testing Architecture

### Dual Testing Framework Strategy

- **Jest** (`src/jest-tests/`): Unit tests with comprehensive mocking. Path: `@/` alias maps to `src/`
- **Mocha** (`src/mocha-tests/`): Integration tests using real VS Code API

### Jest Test Patterns

```typescript
// Standard unit test structure
import { functionName } from '@/path/to/function';
import {
  makeTextDocument,
  createMockTextEditorEdit,
} from '@/jest-tests/mocks/helpers';

// Always mock dependencies
jest.mock('@/debug-message/js/JSDebugMessage/dependency');

describe('functionName', () => {
  const mockDependency = dependency as jest.MockedFunction<typeof dependency>;

  beforeEach(() => {
    jest.clearAllMocks();
    mockDependency.mockReturnValue(expectedValue);
  });
});
```

### Critical Test Utilities

- `makeTextDocument(lines: string[])`: Creates VS Code TextDocument mock
- `createMockTextEditorEdit()`: Creates TextEditorEdit mock
- Path: `src/jest-tests/mocks/helpers/`

## Development Workflows

### Running Tests

```bash
# Jest (fast unit tests)
npm run test:jest

# Mocha (integration tests, slower)
npm run test:mocha

# Build and package
npm run build
```

### Jest Configuration

- **Single test**: Modify `jest.config.ts` testMatch to specific file path
- **All tests**: `testMatch: ['<rootDir>/src/jest-tests/**/*.test.ts']`
- **Module resolution**: `@/` maps to `src/`, mocks VS Code and p-limit

## Code Conventions

### File Organization

- **Functions**: One main export per file with index.ts re-export
- **Tests**: Mirror source structure in `jest-tests/unit/` or `mocha-tests/integration/`
- **Helpers**: Shared utilities in respective `/helpers/` directories

### TypeScript Patterns

- **Strict typing**: Avoid `any`, use proper type imports from `@/entities`
- **Mock typing**: `functionName as jest.MockedFunction<typeof functionName>`
- **Entity imports**: Import types from `@/entities` (LogMessageType, ExtensionProperties, etc.)

### AST Integration

- **Context detection**: Functions check for empty blocks, ternary expressions, function parameters
- **Line calculation**: Each LogMessageType has specialized line insertion logic
- **Metadata usage**: LogMessage.metadata contains context info (line numbers, paths, etc.)

## Extension-Specific Patterns

### Command Structure

All commands follow this pattern:

```typescript
export function commandName(): Command {
  return {
    name: 'turboConsoleLog.commandName',
    handler: async ({ extensionProperties, debugMessage, args }) => {
      // Command logic using debugMessage interface
    },
  };
}
```

### Pro Bundle System

- **Freemium detection**: Check global state for license-key/pro-bundle
- **Dynamic loading**: Pro features loaded via eval() of fetched bundle
- **Repair mode**: UI for handling Pro bundle failures

## Key Integration Points

### VS Code API Dependencies

- **TextDocument/TextEditorEdit**: Core editing operations
- **Selection/Range**: Cursor position and text manipulation
- **Configuration**: Extension settings via workspace.getConfiguration()
- **Commands**: Registration and execution of extension commands

### External Dependencies

- **axios**: Pro bundle fetching (only in Pro utilities)
- **p-limit**: Concurrency control (mocked in tests)

When working on this codebase:

1. **Always test**: Write Jest unit tests for logic, use existing mock patterns
2. **Follow typing**: Import proper types, avoid any, use jest.MockedFunction
3. **Understand flow**: Debug message detection → line calculation → content generation → insertion
4. **Mock dependencies**: Use established mocking patterns in jest-tests/mocks/
5. **Check coverage**: Aim for comprehensive test scenarios including edge cases

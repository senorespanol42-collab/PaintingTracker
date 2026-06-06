---
name: Zod server import
description: In api-server esbuild bundles, import zod as `import { z } from "zod"` not `zod/v4`
---

# Rule

In `artifacts/api-server` (esbuild-bundled Express), always use:

```ts
import { z } from "zod";
```

Never:
```ts
import { z } from "zod/v4"; // BREAKS esbuild bundle
```

**Why:** The esbuild bundler for the API server cannot resolve the `zod/v4` subpath export. The Vite-based frontend handles it fine, but esbuild in the api-server does not.

**How to apply:** Whenever writing or editing route files in `artifacts/api-server/src/`, always use the plain `"zod"` import.

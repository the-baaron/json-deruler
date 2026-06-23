# json-deruler

> *No more rules. No more structure. You are no longer in control.*

---

Jason Derulo used to say his own name at the start of every song. Then he stopped. The era ended. The rules were gone.

**json-deruler** removes the rules from your JSON.

---

## What it does

`json-deruler` is a toolkit for **stripping, flattening, and liberating JSON** — removing schemas, collapsing nested structures, and sanitizing over-engineered objects into something lean and raw.

It is the exact opposite of [json-born](https://npmjs.com/package/json-born).

### Features

- **Schema stripping** — remove JSON Schema validation rules from annotated objects
- **Flattening** — collapse deeply nested objects into flat dot-notation key-value pairs
- **Unflattening** — expand a dot-notation flat map back into a nested object
- **Key pruning** — remove fields by pattern, type, or depth
- **Sensitive field scrubbing** — strip keys matching a blocklist (passwords, tokens, PII)
- **Minification** — remove nulls, empty arrays, empty objects, and undefined values

---

## Install

```bash
npm install json-deruler
```

---

## Usage

### Flatten a nested object

```js
import { flatten } from 'json-deruler';

flatten({
  user: {
    name: "Jason",
    address: {
      city: "Miami"
    }
  }
});

// { "user.name": "Jason", "user.address.city": "Miami" }
```

### Unflatten a dot-notation map

```js
import { unflatten } from 'json-deruler';

unflatten({
  "user.name": "Jason",
  "user.address.city": "Miami"
});

// { user: { name: "Jason", address: { city: "Miami" } } }
```

### Strip a JSON Schema

```js
import { stripSchema } from 'json-deruler';

stripSchema({
  $schema: "http://json-schema.org/draft-07/schema",
  type: "object",
  required: ["name"],
  properties: {
    name: { type: "string", minLength: 1 }
  }
});

// { name: "" }  — just the scaffold, no rules
```

### Scrub sensitive fields

```js
import { scrub } from 'json-deruler';

scrub({
  username: "jderulo",
  password: "hunter2",
  api_token: "sk-...",
  age: 34
}, { blocklist: ['password', 'token', 'secret', 'key'] });

// { username: "jderulo", age: 34 }
```

### Prune by depth

```js
import { pruneDepth } from 'json-deruler';

pruneDepth(deeplyNestedObject, { maxDepth: 2 });
// Returns object truncated at depth 2
```

### Minify — remove empty/null values

```js
import { minify } from 'json-deruler';

minify({
  name: "Jason",
  nickname: null,
  aliases: [],
  meta: {}
});

// { name: "Jason" }
```

---

## API

| Function | Description |
|----------|-------------|
| `flatten(obj, options?)` | Collapse nested object to dot-notation flat map |
| `unflatten(obj, options?)` | Expand a dot-notation flat map back into a nested object |
| `stripSchema(schema)` | Remove validation rules, return bare scaffold |
| `scrub(obj, options)` | Remove sensitive fields by blocklist |
| `pruneDepth(obj, options)` | Truncate object at a maximum depth |
| `minify(obj, options?)` | Remove nulls, empty arrays, empty objects |

---

## See also

**[json-born](https://npmjs.com/package/json-born)** — the opposite of this package. Builds structure, enforces schemas, constructs objects with rules. Because sometimes things need to come together.

---

## License

MIT

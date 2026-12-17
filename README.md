# CV Application

The Odin Project's CV Application project, built with React and Vite.

Fill in your name and contact details, your schools and your jobs. Each section has its own Edit and Save. Every dated entry is drawn on a yellow tape measure that runs up to now, so gaps and overlaps show at a glance. The CV is kept in this browser and the Print button gives a clean page.

## Run it

```
npm ci --ignore-scripts
npm run dev      # local server
npm test         # Vitest and React Testing Library
npm run build    # production files in dist/
```

## What it checks

- Name, email and phone are checked on Save, with the fix written under the field and focus moved to the first problem.
- Dates must be real months, not in the future, and an end can't come before its start.
- A damaged saved copy is kept aside instead of being thrown away.
- Keyboard use and reduced motion are tested.

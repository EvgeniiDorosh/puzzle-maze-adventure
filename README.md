### Puzzle Maze Adventure

A browser puzzle adventure built with Phaser 3 and TypeScript. The player explores a fog-of-war maze, solves maths tasks to open doors, and collects keys to reach the exit.

#### Requirements

- Node.js 22.12 or newer
- npm

#### Setup

    npm install

#### Scripts

| Command           | Purpose                                              |
|-------------------|------------------------------------------------------|
| `npm run dev`     | Start the development server                         |
| `npm run build`   | Type-check and build to `dist/`                      |
| `npm run preview` | Serve the production build locally                   |
| `npm test`        | Run unit tests with Vitest                           |

#### Deployment

The build is served from a subpath on GitHub Pages. Set `VITE_BASE` to the repository path, for example:

    VITE_BASE=/puzzle-maze-adventure/ npm run build

Locally `VITE_BASE` defaults to `/`.

#### Project layout

    src/
      core/        shared utilities (paths, errors, storage)
      main.ts      Phaser game entry point
    public/
      assets/      atlas and other static files (copied as-is)
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';

import envPaths from 'env-paths';
import { join } from 'path-browserify';

import { DIRECTORY_NAME } from '../config';

const OLD_PROJECTS_PATH = join(homedir(), DIRECTORY_NAME);
// Windows redirects the AppData writes of Store apps to a folder wiped on uninstall, so projects live in the home folder.
// The name differs from OLD_PROJECTS_PATH, which would take over the projects of a regular install.
const DEFAULT_PROJECTS_PATH = process.windowsStore ? join(homedir(), `${DIRECTORY_NAME}-Store`) : envPaths(DIRECTORY_NAME, { suffix: '' }).data;
export const PROJECTS_PATH = existsSync(OLD_PROJECTS_PATH) ? OLD_PROJECTS_PATH : DEFAULT_PROJECTS_PATH;

// Disk cache of the image resizer, filled by the ea:// protocol handler
export const RESIZER_CACHE_PATH = join(PROJECTS_PATH, '.cache');

export * from '../config';

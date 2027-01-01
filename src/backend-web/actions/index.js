import { isIos } from '@braintree/browser-detection';
import { getEncodingProfile, getFFmpegArgs, parseFFmpegLogs } from '@common/ffmpeg';
import { LS_CAMERA_SETTINGS, LS_SETTINGS } from '@config-web';
import { extensionToMimeType } from '@core/frameTypes';
import { fetchFile } from '@ffmpeg/util';
import { saveAs } from 'file-saver';
import JSZip from 'jszip';
import { v4 as uuidv4 } from 'uuid';

import { createBuffer, flushBuffers, getBuffer } from './buffer';
import { getFFmpeg } from './ffmpeg';
import { createFrame } from './frames';
import { createProject, deleteProject, getAllProjects, getProject, saveProject } from './projects';
import { exportWithWebCodecs, isWebCodecsAvailable } from './webcodecs';

let events = [];
let currentDirectory = null;

const FRAME_TYPES = {
  MASKING_BACKGROUND: '-background',
  MASKING_FOREGROUND: '-foreground',
  MASKING_TRANSPARENT: '-transparent',
  FRAME: '',
};

// Scene number (1-based, deleted scenes are skipped) padded to 4 digits, used as export frame prefix
const getScenePrefix = (scenes, trackId) => `${scenes.slice(0, trackId + 1).filter((scene) => !scene?.deleted).length}`.padStart(4, '0');

export const addEventListener = (name, callback) => {
  events.push([name, callback]);
};

export const removeEventListener = (name, callback) => {
  events = events.filter(([evtName, evtCallback]) => evtName !== name || evtCallback !== callback);
};

export const sendEvent = (name, data) => {
  for (const [eventName, eventCallback] of events) {
    if (eventName === name && typeof eventCallback === 'function') {
      eventCallback(name, data);
    }
  }
};

const computeProject = async (data) => {
  const copiedData = structuredClone(data);
  const scenes = await Promise.all(
    copiedData?.project?.scenes?.map(async (scene) => {
      return {
        ...scene,
        id: scene.id || uuidv4(),
        deleted: scene.deleted || false,
        pictures: await Promise.all(
          scene.pictures.map(async (picture) => ({
            ...picture,
            link: `/api/pictures/${picture.filename}`,
            metaLink: `/api/pictures/${picture.filename}?infos=json`,
            ...(picture?.masking
              ? {
                  masking: {
                    background: picture?.masking?.background
                      ? {
                          ...picture?.masking?.background,
                          link: `/api/pictures/${picture?.masking?.background?.filename}`,
                          metaLink: `/api/pictures/${picture?.masking?.background?.filename}?infos=json`,
                        }
                      : null,
                    foreground: picture?.masking?.foreground
                      ? {
                          ...picture?.masking?.foreground,
                          link: `/api/pictures/${picture?.masking?.foreground?.filename}`,
                          metaLink: `/api/pictures/${picture?.masking?.foreground?.filename}?infos=json`,
                        }
                      : null,
                    transparent: picture?.masking?.transparent
                      ? {
                          ...picture?.masking?.transparent,
                          link: `/api/pictures/${picture?.masking?.transparent?.filename}`,
                          metaLink: `/api/pictures/${picture?.masking?.transparent?.filename}?infos=json`,
                        }
                      : null,
                  },
                }
              : {}),
          }))
        ),
      };
    })
  );

  let output = {
    id: copiedData.id,
    project: {
      ...copiedData?.project,
      scenes,
    },
  };

  delete output._path;
  delete output._file;

  return output;
};

export const Actions = {
  GET_LAST_VERSIONS: async () => {
    return { stable: null, beta: null }; // Web version is always up-to-date, ignore update detection
  },
  GET_PROJECTS: async () => {
    const projects = await getAllProjects();
    return Promise.all(projects.map((d) => computeProject(d)));
  },
  NEW_PROJECT: async (evt, { title }) => {
    const settings = await Actions.GET_SETTINGS();
    const id = await createProject(title, settings?.DEFAULT_FPS);
    const project = await getProject(id);
    return computeProject(project);
  },
  GET_PROJECT: async (evt, { project_id }) => {
    const project = await getProject(project_id);
    return computeProject(project);
  },
  SAVE_PROJECT: async (evt, { project_id, data }) => {
    if (!data) {
      return null;
    }
    await saveProject(project_id, data);
    const project = await getProject(project_id);
    return computeProject(project);
  },
  DELETE_PROJECT: async (evt, { project_id }) => {
    await deleteProject(project_id);
    return null;
  },
  OPEN_LINK: async (evt, { link }) => {
    window.open(link, '_blank');
    return null;
  },
  SAVE_PICTURE: async (evt, { buffer, extension = 'dat' }) => {
    const frameId = await createFrame(buffer, extension);
    const ext = extension || 'dat';
    const filename = `${frameId}.${ext}`;
    return {
      filename,
      deleted: false,
      length: 1,
      link: `/api/pictures/${filename}`,
      metaLink: `/api/pictures/${filename}?infos=json`,
    };
  },
  GET_SETTINGS: async () => {
    try {
      return {
        ...JSON.parse(localStorage.getItem(LS_SETTINGS)),
      };
    } catch (err) {
      return {};
    }
  },
  SAVE_SETTINGS: async (evt, { settings }) => {
    localStorage.setItem(LS_SETTINGS, JSON.stringify(settings));
    return {
      ...settings,
    };
  },
  GET_CAMERA_SETTINGS: async (evt, { cameraId }) => {
    try {
      return JSON.parse(localStorage.getItem(LS_CAMERA_SETTINGS))?.[cameraId] || {};
    } catch (err) {
      return {};
    }
  },
  SAVE_CAMERA_SETTINGS: async (evt, { cameraId, settings }) => {
    let allSettings = {};
    try {
      allSettings = JSON.parse(localStorage.getItem(LS_CAMERA_SETTINGS)) || {};
    } catch (err) {
      allSettings = {};
    }
    localStorage.setItem(LS_CAMERA_SETTINGS, JSON.stringify({ ...allSettings, [cameraId]: settings || {} }));
    return {
      ...settings,
    };
  },
  SYNC: async () => {
    return null;
  },
  GET_SYNC_LIST: async () => {
    return [];
  },
  APP_CAPABILITIES: async () => {
    const capabilities = ['SHORTCUTS', 'EXPORT_VIDEO', 'EXPORT_VIDEO_H264', 'EXPORT_VIDEO_VP8', 'EXPORT_VIDEO_PRORES', 'EXPORT_FRAMES', 'EXPORT_FRAMES_ZIP'];
    if (await isWebCodecsAvailable('hevc')) capabilities.push('EXPORT_VIDEO_HEVC');
    if (await isWebCodecsAvailable('vp9')) capabilities.push('EXPORT_VIDEO_VP9');
    if (!isIos()) {
      capabilities.push('FULLSCREEN');
    }
    return capabilities;
  },
  // OSC needs UDP/TCP sockets, which browsers can't open
  EVENT: async () => {
    return null;
  },
  OSC_SET_STATE: async () => {
    return null;
  },
  OSC_GET_STATUS: async () => {
    return { state: 'DISABLED', message: null, addresses: [] };
  },
  EXPORT_SELECT_PATH: async (evt, { compress_as_zip = false }) => {
    currentDirectory = null;

    if (!compress_as_zip) {
      try {
        if ('showDirectoryPicker' in self) {
          const dirHandle = await window.showDirectoryPicker();
          currentDirectory = await dirHandle.getDirectoryHandle('frames', {
            create: true,
          });
          return currentDirectory ? true : null;
        }
      } catch (err) {
        currentDirectory = false;
        return null;
      }
    }
    return true;
  },
  EXPORT_BUFFER: async (evt, { buffer_id, buffer }) => {
    await createBuffer(buffer_id, buffer);
  },
  EXPORT: async (
    evt,
    {
      project_id,
      track_id,
      mode = 'video',
      format = 'h264',
      frames = [],
      custom_output_framerate = false,
      compress_as_zip = false,
      custom_output_framerate_number = 10,
      endpoint = null, //eslint-disable-line no-unused-vars
    }
  ) => {
    const trackId = Number(track_id);
    const project = await getProject(project_id);

    // Frames export
    if (mode === 'frames') {
      const scenePrefix = getScenePrefix(project.project.scenes, trackId);
      if (compress_as_zip) {
        // Fallback on regular ZIP
        const zip = new JSZip();
        for (let i = 0; i < frames.length; i++) {
          const frame = frames[i];
          const buffer = await getBuffer(frame.buffer_id);
          zip.file(`${scenePrefix}_${frame.index.toString().padStart(6, '0')}${FRAME_TYPES[frame.type]}.${frame.extension}`, buffer);
        }
        zip.generateAsync({ type: 'blob' }).then((content) => {
          saveAs(content, 'frames.zip');
        });
      } else if (currentDirectory !== null) {
        // Use FileSystem API (Chromium only)
        if (currentDirectory !== false) {
          for (let i = 0; i < frames.length; i++) {
            const frame = frames[i];
            const buffer = await getBuffer(frame.buffer_id);
            const fileHandle = await currentDirectory.getFileHandle(`${scenePrefix}_${frame.index.toString().padStart(6, '0')}${FRAME_TYPES[frame.type]}.${frame.extension}`, { create: true });
            const writable = await fileHandle.createWritable();
            await writable.write(buffer);
            await writable.close();
          }
        }
        currentDirectory = null;
      } else {
        let blob = null;
        for (let i = 0; i < frames.length; i++) {
          const frame = frames[i];
          const buffer = await getBuffer(frame.buffer_id);
          const filename = `${scenePrefix}_${frame.index.toString().padStart(6, '0')}${FRAME_TYPES[frame.type]}.${frame.extension}`;
          blob = new Blob([buffer], { type: extensionToMimeType(frame?.extension) });
          saveAs(blob, filename);
          blob = null;
          await new Promise((r) => setTimeout(r, 500));
        }
      }
    }

    if (mode === 'video') {
      // Two distinct rates: the animation plays at the scene framerate, while the
      // custom output framerate only changes the rate of the video file itself.
      const animationFps = project.project.scenes[trackId].framerate;
      const outputFps = custom_output_framerate && custom_output_framerate_number ? Math.max(animationFps, Number(custom_output_framerate_number)) : animationFps;
      const useWebCodecs = await isWebCodecsAvailable(format);

      if (useWebCodecs) {
        const frameBuffers = [];
        for (const frame of frames) {
          const buffer = await getBuffer(frame.buffer_id);
          frameBuffers.push({ buffer });
        }

        const result = await exportWithWebCodecs(frameBuffers, format, animationFps, outputFps, (progress) => {
          sendEvent('FFMPEG_PROGRESS', { progress });
        });

        saveAs(new Blob([result.buffer], { type: result.mimeType }), result.filename);
      } else {
        const handleData = (data) => {
          parseFFmpegLogs(data?.message || '', frames.length || 0, custom_output_framerate ? custom_output_framerate_number : undefined, (progress) => {
            sendEvent('FFMPEG_PROGRESS', { progress });
          });
        };

        const ffmpeg = await getFFmpeg(handleData);

        for (const frame of frames) {
          const buffer = await getBuffer(frame.buffer_id);
          await ffmpeg.writeFile(`frame-${frame.index.toString().padStart(6, '0')}.${frame.extension}`, await fetchFile(new Blob([buffer])));
        }

        const profile = getEncodingProfile(format);
        const output = `video.${profile.extension}`;

        const args = getFFmpegArgs(format, output, project.project.scenes[trackId].framerate, {
          customOutputFramerate: custom_output_framerate,
          customOutputFramerateNumber: custom_output_framerate_number,
        });

        console.log(`🎞️ FFmpeg ${args.map((e) => `"${e}"`).join(' ')}`);

        await ffmpeg.exec(args);
        const data = await ffmpeg.readFile(output);
        saveAs(new Blob([data.buffer], { type: 'application/octet-stream' }), output);
      }
    }

    await flushBuffers();
    return true;
  },
  DISCORD_ACTIVITY: () => {},
  TOUCAN_CAMERA_SERVER_GET_CONFIG: () => null,
  TOUCAN_CAMERA_SERVER_SET_CONFIG: () => null,
  TOUCAN_CAMERA_SERVER_STOP: () => null,
};

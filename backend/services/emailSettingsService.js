import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";


/* ============================================================
   PATH
============================================================ */

const __filename =
  fileURLToPath(import.meta.url);

const __dirname =
  path.dirname(__filename);

const SERVER_DIR =
  path.resolve(
    __dirname,
    ".."
  );

const PROJECT_ROOT =
  path.resolve(
    SERVER_DIR,
    ".."
  );

const SETTINGS_DIR =
  path.join(
    PROJECT_ROOT,
    "model_outputs",
    "settings"
  );

const SETTINGS_PATH =
  path.join(
    SETTINGS_DIR,
    "email_settings.json"
  );


/* ============================================================
   ENSURE DIRECTORY
============================================================ */

function ensureDirectory() {

  if (
    !fs.existsSync(
      SETTINGS_DIR
    )
  ) {

    fs.mkdirSync(
      SETTINGS_DIR,
      {
        recursive: true
      }
    );

  }

}


/* ============================================================
   SAVE SETTINGS
============================================================ */

export function saveEmailSettings(
  settings
) {

  ensureDirectory();


  const data = {

    smtpHost:
      settings.smtpHost,

    smtpPort:
      Number(
        settings.smtpPort || 587
      ),

    smtpUsername:
      settings.smtpUsername,

    smtpPassword:
      settings.smtpPassword,

    managerEmail:
      settings.managerEmail,

    updatedAt:
      new Date().toISOString()

  };


  fs.writeFileSync(

    SETTINGS_PATH,

    JSON.stringify(
      data,
      null,
      2
    ),

    "utf8"

  );


  return data;

}


/* ============================================================
   READ SETTINGS
============================================================ */

export function getEmailSettings() {

  if (
    !fs.existsSync(
      SETTINGS_PATH
    )
  ) {

    return null;

  }


  try {

    return JSON.parse(
      fs.readFileSync(
        SETTINGS_PATH,
        "utf8"
      )
    );

  } catch (error) {

    console.error(
      "Failed to read email settings:",
      error
    );

    return null;

  }

}


/* ============================================================
   DELETE SETTINGS
============================================================ */

export function deleteEmailSettings() {

  if (
    fs.existsSync(
      SETTINGS_PATH
    )
  ) {

    fs.unlinkSync(
      SETTINGS_PATH
    );

  }

}


export default {

  saveEmailSettings,

  getEmailSettings,

  deleteEmailSettings

};
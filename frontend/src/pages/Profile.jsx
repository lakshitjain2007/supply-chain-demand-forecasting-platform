import React, {
  useEffect,
  useState
} from "react";


const API_URL =
  import.meta.env.VITE_API_URL.replace(/\/api$/, "");


export default function Profile() {

  const [settings, setSettings] =
    useState({

      smtpHost:
        "smtp.gmail.com",

      smtpPort:
        587,

      smtpUsername:
        "",

      smtpPassword:
        "",

      managerEmail:
        ""

    });


  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");


  /* ==========================================================
     LOAD SAVED SETTINGS
  ========================================================== */

  useEffect(() => {

    loadEmailSettings();

  }, []);


  async function loadEmailSettings() {

    try {

      setLoading(true);

      setError("");


      const response =
        await fetch(
          `${API_URL}/api/email-settings`
        );


      const data =
        await response.json();


      if (
        data.success &&
        data.configured &&
        data.settings
      ) {

        setSettings({

          smtpHost:
            data.settings.smtpHost ||
            "smtp.gmail.com",

          smtpPort:
            data.settings.smtpPort ||
            587,

          smtpUsername:
            data.settings.smtpUsername ||
            "",

          /*
           * Password is never returned
           * by the backend.
           */

          smtpPassword:
            "",

          managerEmail:
            data.settings.managerEmail ||
            ""

        });

      }

    } catch (err) {

      console.error(
        "Failed to load email settings:",
        err
      );

      setError(
        "Unable to load email settings."
      );

    } finally {

      setLoading(false);

    }

  }


  /* ==========================================================
     HANDLE INPUT
  ========================================================== */

  function handleChange(
    event
  ) {

    const {
      name,
      value
    } = event.target;


    setSettings(
      previous => ({

        ...previous,

        [name]:
          value

      })
    );

  }


  /* ==========================================================
     SAVE
  ========================================================== */

  async function handleSubmit(
    event
  ) {

    event.preventDefault();


    setSaving(true);

    setMessage("");

    setError("");


    try {

      const response =
        await fetch(
          `${API_URL}/api/email-settings`,
          {

            method:
              "POST",

            headers: {

              "Content-Type":
                "application/json"

            },

            body:
              JSON.stringify(
                settings
              )

          }
        );


      const data =
        await response.json();


      if (
        !response.ok ||
        !data.success
      ) {

        throw new Error(
          data.message ||
          "Failed to save email settings."
        );

      }


      setMessage(
        "Email settings saved successfully."
      );


      /*
       * Do not keep the password
       * visible after saving.
       */

      setSettings(
        previous => ({

          ...previous,

          smtpPassword:
            ""

        })
      );


    } catch (err) {

      console.error(
        "Email settings error:",
        err
      );

      setError(
        err.message ||
        "Failed to save email settings."
      );

    } finally {

      setSaving(false);

    }

  }


  /* ==========================================================
     LOADING
  ========================================================== */

  if (loading) {

    return (

      <div className="profile-page">

        <h1>
          Profile
        </h1>

        <p>
          Loading email settings...
        </p>

      </div>

    );

  }


  /* ==========================================================
     PAGE
  ========================================================== */

  return (

    <div className="profile-page">

      <div className="profile-header">

        <h1>
          Profile
        </h1>

        <p>
          Manage your account and email
          notification settings.
        </p>

      </div>


      {/* ======================================================
          EMAIL CONFIGURATION
      ====================================================== */}

      <div className="profile-card">

        <div className="profile-card-header">

          <div>

            <h2>
              Email Configuration
            </h2>

            <p>
              Configure the email account used
              to send reports to the manager.
            </p>

          </div>

        </div>


        <form
          className="email-settings-form"
          onSubmit={
            handleSubmit
          }
        >

          {/* SMTP HOST */}

          <div className="profile-form-group">

            <label htmlFor="smtpHost">
              SMTP Host
            </label>

            <input
              id="smtpHost"
              name="smtpHost"
              type="text"
              value={
                settings.smtpHost
              }
              onChange={
                handleChange
              }
              placeholder="smtp.gmail.com"
              required
            />

          </div>


          {/* SMTP PORT */}

          <div className="profile-form-group">

            <label htmlFor="smtpPort">
              SMTP Port
            </label>

            <input
              id="smtpPort"
              name="smtpPort"
              type="number"
              value={
                settings.smtpPort
              }
              onChange={
                handleChange
              }
              placeholder="587"
              required
            />

          </div>


          {/* SENDER EMAIL */}

          <div className="profile-form-group">

            <label htmlFor="smtpUsername">
              Sender Email
            </label>

            <input
              id="smtpUsername"
              name="smtpUsername"
              type="email"
              value={
                settings.smtpUsername
              }
              onChange={
                handleChange
              }
              placeholder="your@email.com"
              required
            />

          </div>


          {/* APP PASSWORD */}

          <div className="profile-form-group">

            <label htmlFor="smtpPassword">
              SMTP App Password
            </label>

            <input
              id="smtpPassword"
              name="smtpPassword"
              type="password"
              value={
                settings.smtpPassword
              }
              onChange={
                handleChange
              }
              placeholder="Enter app password"
              required
            />

            <span className="profile-help-text">
              For Gmail, use a Google App Password.
            </span>

          </div>


          {/* MANAGER EMAIL */}

          <div className="profile-form-group">

            <label htmlFor="managerEmail">
              Manager Email
            </label>

            <input
              id="managerEmail"
              name="managerEmail"
              type="email"
              value={
                settings.managerEmail
              }
              onChange={
                handleChange
              }
              placeholder="manager@company.com"
              required
            />

            <span className="profile-help-text">
              Weekly supply-chain summaries and
              purchase-order reports will be sent here.
            </span>

          </div>


          {/* SUCCESS */}

          {message && (

            <div className="profile-success">

              ✓ {message}

            </div>

          )}


          {/* ERROR */}

          {error && (

            <div className="profile-error">

              {error}

            </div>

          )}


          {/* SAVE */}

          <div className="profile-actions">

            <button
              type="submit"
              className="profile-save-button"
              disabled={saving}
            >

              {saving
                ? "Saving..."
                : "Save Email Settings"
              }

            </button>

          </div>

        </form>

      </div>

    </div>

  );

}



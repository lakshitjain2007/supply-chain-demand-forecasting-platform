import React, {
  useEffect,
  useState
} from "react";

import {
  Mail,
  Save,
  ShieldCheck
} from "lucide-react";


const API_URL =
  import.meta.env.VITE_API_URL.replace(/\/api$/, "");


export default function EmailSettings() {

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

    loadSettings();

  }, []);


  async function loadSettings() {

    try {

      setLoading(true);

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

          smtpPassword:
            "",

          managerEmail:
            data.settings.managerEmail ||
            ""

        });

      }

    } catch (err) {

      console.error(
        "Email settings loading error:",
        err
      );

      setError(
        "Unable to load saved email settings."
      );

    } finally {

      setLoading(false);

    }

  }


  /* ==========================================================
     CHANGE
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


    setMessage("");

    setError("");

  }


  /* ==========================================================
     SAVE
  ========================================================== */

  async function handleSave(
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
       * in the React state after saving.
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
        "Email settings save error:",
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

      <main className="page-content">

        <div className="email-settings-page">

          <p>
            Loading email settings...
          </p>

        </div>

      </main>

    );

  }


  /* ==========================================================
     PAGE
  ========================================================== */

  return (

    <main className="page-content">

      <div className="email-settings-page">


        {/* ====================================================
            HEADER
        ==================================================== */}

        <div className="email-settings-page-header">

          <div className="email-settings-title">

            <div className="email-settings-icon">

              <Mail size={22} />

            </div>

            <div>

              <h1>
                Email Settings
              </h1>

              <p>
                Configure email delivery for
                supply chain reports.
              </p>

            </div>

          </div>

        </div>


        {/* ====================================================
            SETTINGS CARD
        ==================================================== */}

        <div className="email-settings-card">

          <div className="email-settings-card-header">

            <div>

              <h2>
                Email Configuration
              </h2>

              <p>
                These settings are used when
                sending the weekly summary and
                purchase-order report.
              </p>

            </div>

            <ShieldCheck
              size={22}
            />

          </div>


          <form
            onSubmit={
              handleSave
            }
          >


            {/* ==================================================
                SMTP HOST
            ================================================== */}

            <div className="email-form-group">

              <label>
                SMTP Host
              </label>

              <input
                type="text"
                name="smtpHost"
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


            {/* ==================================================
                SMTP PORT
            ================================================== */}

            <div className="email-form-group">

              <label>
                SMTP Port
              </label>

              <input
                type="number"
                name="smtpPort"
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


            {/* ==================================================
                SENDER EMAIL
            ================================================== */}

            <div className="email-form-group">

              <label>
                Sender Email
              </label>

              <input
                type="email"
                name="smtpUsername"
                value={
                  settings.smtpUsername
                }
                onChange={
                  handleChange
                }
                placeholder="your@gmail.com"
                required
              />

            </div>


            {/* ==================================================
                APP PASSWORD
            ================================================== */}

            <div className="email-form-group">

              <label>
                SMTP App Password
              </label>

              <input
                type="password"
                name="smtpPassword"
                value={
                  settings.smtpPassword
                }
                onChange={
                  handleChange
                }
                placeholder="Enter app password"
                required
              />

              <span>
                For Gmail, use a Google App Password.
              </span>

            </div>


            {/* ==================================================
                MANAGER EMAIL
            ================================================== */}

            <div className="email-form-group">

              <label>
                Manager Email
              </label>

              <input
                type="email"
                name="managerEmail"
                value={
                  settings.managerEmail
                }
                onChange={
                  handleChange
                }
                placeholder="manager@company.com"
                required
              />

              <span>
                The weekly supply chain summary
                and PO report will be sent to this address.
              </span>

            </div>


            {/* ==================================================
                STATUS
            ================================================== */}

            {message && (

              <div className="email-settings-success">

                ✓ {message}

              </div>

            )}


            {error && (

              <div className="email-settings-error">

                {error}

              </div>

            )}


            {/* ==================================================
                SAVE
            ================================================== */}

            <div className="email-settings-actions">

              <button
                type="submit"
                disabled={saving}
              >

                <Save size={17} />

                {saving
                  ? "Saving..."
                  : "Save Email Settings"
                }

              </button>

            </div>


          </form>

        </div>

      </div>

    </main>

  );

}




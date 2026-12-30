import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  Bot,
  Send,
  Sparkles,
  TrendingUp,
  Store,
  Package,
  BarChart3,
  User,
} from "lucide-react";


/* ============================================================
   API
============================================================ */

const API_BASE =
  import.meta.env.VITE_API_URL.replace(/\/api$/, "");


/* ============================================================
   QUICK QUESTIONS
============================================================ */

const quickQuestions = [
  {
    label: "Explain the forecast",
    icon: TrendingUp,
    question:
      "Explain the demand forecast for the next 7 days.",
  },

  {
    label: "Why is demand changing?",
    icon: BarChart3,
    question:
      "Why is demand changing in the upcoming week.",
  },

  {
    label: "Stores needing inventory",
    icon: Store,
    question:
      "Which stores are likely to need more inventory?",
  },

  {
    label: "Inventory risk",
    icon: Package,
    question:
      "Which inventory risks should I focus on?",
  },
];


/* ============================================================
   AI INSIGHTS PAGE
============================================================ */

function AIInsights() {

  const [messages, setMessages] =
    useState([
      {
        id: 1,

        role: "assistant",

        text:
          "Hello! I'm your AI Forecast Assistant. "
          + "Ask me about the seven-day demand forecast, "
          + "store behaviour or inventory requirements.",
      },
    ]);


  const [input, setInput] =
    useState("");


  const [loading, setLoading] =
    useState(false);


  /* ==========================================================
     ASK GEMINI
  ========================================================== */

  const sendMessage = async () => {

    const question =
      input.trim();


    if (
      !question ||
      loading
    ) {

      return;

    }


    /* --------------------------------------------------------
       USER MESSAGE
    -------------------------------------------------------- */

    const userMessage = {

      id:
        Date.now(),

      role:
        "user",

      text:
        question,

    };


    setMessages(
      previous => [
        ...previous,
        userMessage,
      ]
    );


    setInput("");

    setLoading(true);


    try {

      /* ======================================================
         API REQUEST
      ====================================================== */

      const response =
        await fetch(
          `${API_BASE}/api/ai-assistant/ask`,
          {

            method:
              "POST",

            headers: {

              "Content-Type":
                "application/json",

            },

            body:
              JSON.stringify({

                question:
                  question,

              }),

          }
        );


      /* ======================================================
         READ RESPONSE
      ====================================================== */

      const result =
        await response.json();


      if (
        !response.ok ||
        !result.success
      ) {

        throw new Error(
          result.message ||
          "AI assistant failed."
        );

      }


      /* ======================================================
         AI MESSAGE
      ====================================================== */

      const assistantMessage = {

        id:
          Date.now() + 1,

        role:
          "assistant",

        text:
          result.answer ||
          "I could not generate an answer.",

      };


      setMessages(
        previous => [
          ...previous,
          assistantMessage,
        ]
      );


    } catch (error) {

      console.error(
        "AI Assistant error:",
        error
      );


      const errorMessage = {

        id:
          Date.now() + 1,

        role:
          "assistant",

        text:
          `Sorry, I couldn't process your request. ${
            error.message ||
            "Please try again."
          }`,

      };


      setMessages(
        previous => [
          ...previous,
          errorMessage,
        ]
      );


    } finally {

      setLoading(false);

    }

  };


  /* ==========================================================
     ENTER KEY
  ========================================================== */

  const handleKeyDown = (
    event
  ) => {

    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {

      event.preventDefault();

      sendMessage();

    }

  };


  /* ==========================================================
     QUICK QUESTION
  ========================================================== */

  const askQuickQuestion = (
    question
  ) => {

    if (loading) {

      return;

    }


    setInput(
      question
    );

  };


  /* ==========================================================
     RENDER
  ========================================================== */

  return (

    <div className="ai-insights-page">


      {/* =====================================================
          PAGE HEADER
      ===================================================== */}

      <div className="ai-page-header">

        <div>

          <div className="dashboard-eyebrow">

            AI SUPPLY CHAIN INTELLIGENCE

          </div>


          <h1>

            AI Forecast Assistant

          </h1>


          <p>

            Ask questions about demand forecasts,
            store behaviour, inventory and procurement.

          </p>

        </div>


        <div className="ai-status">

          <span className="ai-status-dot"></span>

          AI Engine Online

        </div>

      </div>


      {/* =====================================================
          AI WORKSPACE
      ===================================================== */}

      <div className="ai-workspace">


        {/* ===================================================
            CHAT CARD
        =================================================== */}

        <div className="ai-chat-card">


          {/* =================================================
              CHAT HEADER
          ================================================= */}

          <div className="ai-chat-header">

            <div className="ai-chat-title">

              <div className="ai-avatar">

                <Bot size={19} />

              </div>


              <div>

                <strong>

                  Forecast Intelligence

                </strong>


                <span>

                  Gemini AI Assistant

                </span>

              </div>

            </div>


            <div className="ai-online-badge">

              <span></span>

              Online

            </div>

          </div>


          {/* =================================================
              CHAT MESSAGES
          ================================================= */}

          <div className="ai-messages">

            {messages.map(
              (
                message
              ) => (

                <div
                  key={
                    message.id
                  }

                  className={
                    message.role === "user"
                      ? "ai-message user"
                      : "ai-message assistant"
                  }
                >


                  {/* =========================================
                      MESSAGE AVATAR
                  ========================================= */}

                  <div className="message-avatar">

                    {message.role === "user" ? (

                      <User
                        size={14}
                      />

                    ) : (

                      <Bot
                        size={14}
                      />

                    )}

                  </div>


                  {/* =========================================
                      MESSAGE CONTENT
                  ========================================= */}

                  <div className="message-content">


                    <div className="message-role">

                      {message.role === "user"
                        ? "You"
                        : "AI Assistant"}

                    </div>


                    <div className="message-text">

                      {message.role === "assistant" ? (

                        <ReactMarkdown remarkPlugins={[remarkGfm]}>

                          {message.text}

                        </ReactMarkdown>

                      ) : (

                        message.text

                      )}

                    </div>

                  </div>

                </div>

              )
            )}


            {/* =================================================
                LOADING
            ================================================= */}

            {loading && (

              <div className="ai-message assistant">


                <div className="message-avatar">

                  <Bot
                    size={14}
                  />

                </div>


                <div className="message-content">

                  <div className="message-role">

                    AI Assistant

                  </div>


                  <div className="message-text">

                    Thinking...

                  </div>

                </div>

              </div>

            )}

          </div>


          {/* =================================================
              INPUT
          ================================================= */}

          <div className="ai-input-area">

            <div className="ai-input-wrapper">

              <textarea

                value={
                  input
                }

                onChange={
                  event =>
                    setInput(
                      event.target.value
                    )
                }

                onKeyDown={
                  handleKeyDown
                }

                placeholder={
                  loading
                    ? "AI is thinking..."
                    : "Ask about your forecast..."
                }

                rows={1}

                disabled={
                  loading
                }

              />


              <button

                type="button"

                onClick={
                  sendMessage
                }

                disabled={
                  !input.trim() ||
                  loading
                }

                aria-label="Send message"

              >

                <Send
                  size={16}
                />

              </button>

            </div>


            <span className="ai-input-hint">

              Press Enter to send

            </span>

          </div>

        </div>


        {/* ===================================================
            RIGHT SIDE PANEL
        =================================================== */}

        <div className="ai-side-panel">


          {/* =================================================
              FORECAST CONTEXT
          ================================================= */}

          <div className="ai-context-card">

            <div className="ai-context-header">

              <div className="ai-context-icon">

                <Sparkles
                  size={16}
                />

              </div>


              <div>

                <strong>

                  Forecast Context

                </strong>


                <span>

                  Current model information

                </span>

              </div>

            </div>


            <div className="ai-context-list">


              <div className="ai-context-row">

                <span>

                  Model

                </span>


                <strong>

                  XGBoost

                </strong>

              </div>


              <div className="ai-context-row">

                <span>

                  Forecast horizon

                </span>


                <strong>

                  7 Days

                </strong>

              </div>


              <div className="ai-context-row">

                <span>

                  Forecast status

                </span>


                <strong className="context-success">

                  Ready

                </strong>

              </div>

            </div>

          </div>


          {/* =================================================
              QUICK QUESTIONS
          ================================================= */}

          <div className="ai-questions-card">

            <div className="ai-side-title">

              <strong>

                Ask about your forecast

              </strong>


              <span>

                Quick questions

              </span>

            </div>


            <div className="quick-question-list">

              {quickQuestions.map(
                (
                  item
                ) => {

                  const Icon =
                    item.icon;


                  return (

                    <button

                      key={
                        item.label
                      }

                      className="quick-question"

                      type="button"

                      onClick={() =>
                        askQuickQuestion(
                          item.question
                        )
                      }

                      disabled={
                        loading
                      }

                    >

                      <Icon
                        size={14}
                      />


                      <span>

                        {item.label}

                      </span>

                    </button>

                  );

                }
              )}

            </div>

          </div>


          {/* =================================================
              EXPLANATION SCOPE
          ================================================= */}

          <div className="ai-explanation-card">

            <div className="ai-explanation-icon">

              <Sparkles
                size={15}
              />

            </div>


            <strong>

              What the assistant explains

            </strong>


            <ul>

              <li>

                Demand trends

              </li>


              <li>

                Store-level forecast changes

              </li>


              <li>

                Inventory requirements

              </li>


              <li>

                Procurement implications

              </li>

            </ul>

          </div>

        </div>

      </div>

    </div>

  );

}


export default AIInsights;




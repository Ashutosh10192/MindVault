// src/components/upload.js
import React, { useState } from "react";
import axios from "axios";

function Upload() {
  const [file, setFile] = useState(null);
  const [generatedQuestion, setGeneratedQuestion] = useState("");
  const [context, setContext] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [userAnswer, setUserAnswer] = useState("");
  const [evaluationResult, setEvaluationResult] = useState(null);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      alert("Please select a PDF or Image file to upload!");
      return;
    }
    setIsLoading(true);
    setGeneratedQuestion("");
    setContext("");
    setUserAnswer("");
    setEvaluationResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await axios.post("http://127.0.0.1:8000/upload/", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      setContext(response.data.context);
      setGeneratedQuestion(response.data.generated_question);
    } catch (error) {
      console.error("Error uploading file:", error);
      alert("File upload failed. Please check the console for details.");
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleAnswerSubmit = async (e) => {
    e.preventDefault();
    if (!userAnswer) {
        alert("Please enter an answer!");
        return;
    }

    try {
        const payload = {
            question: generatedQuestion,
            answer: userAnswer,
            context: context
        };
        const response = await axios.post("http://127.0.0.1:8000/evaluate-answer", payload);
        setEvaluationResult(response.data);
    } catch (error) {
        console.error("Error evaluating answer:", error);
        alert("Failed to evaluate the answer.");
    }
  };

  return (
    <div style={{
      border: "1px solid #ccc",
      padding: "2rem",
      margin: "2rem auto",
      maxWidth: "600px",
      borderRadius: "8px",
      textAlign: "center"
    }}>
      <h2>Upload your Document</h2>
      <p>Select a PDF or an Image file to generate a question.</p>
      {/* --- YEH FORM AB COMPLETE HAI --- */}
      <form onSubmit={handleSubmit}>
        <input
          type="file"
          accept=".pdf,.png,.jpg,.jpeg"
          onChange={handleFileChange}
        />
        <br />
        <button type="submit" style={{ marginTop: "1rem" }} disabled={isLoading}>
          {isLoading ? "Processing..." : "Generate Question"}
        </button>
      </form>

      {isLoading && <p style={{ marginTop: "1rem" }}>Please wait, analyzing your document...</p>}

      {generatedQuestion && (
        <div style={{ marginTop: "2rem", textAlign: "left", borderTop: "1px solid #eee", paddingTop: "1rem" }}>
          <h3>Generated Question:</h3>
          <p style={{ fontStyle: "italic", background: "#f9f9f9", padding: "1rem", borderRadius: "4px" }}>
            {generatedQuestion}
          </p>

          <form onSubmit={handleAnswerSubmit} style={{ marginTop: "1.5rem" }}>
            <textarea
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder="Type your answer here..."
              style={{ width: "95%", padding: "0.5rem", fontSize: "1rem", minHeight: "80px" }}
            />
            <br />
            <button type="submit" style={{ marginTop: "0.5rem" }}>Submit Answer</button>
          </form>

          {evaluationResult && (
            <div style={{marginTop: "1rem", padding: "1rem", background: evaluationResult.is_correct ? "#e9f7ef" : "#fdecea", borderRadius: "4px"}}>
                <strong>Result:</strong> {evaluationResult.is_correct ? "Correct" : "Incorrect"}
                <br />
                <strong>Score:</strong> {evaluationResult.score}
            </div>
          )}

          <h4 style={{ marginTop: "1rem" }}>Source Context:</h4>
          <p style={{ fontSize: "0.9rem", color: "#555" }}>
            {context.substring(0, 400)}...
          </p>
        </div>
      )}
    </div>
  );
}

export default Upload;
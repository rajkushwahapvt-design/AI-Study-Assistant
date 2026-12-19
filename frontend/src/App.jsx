import React, { useEffect } from "react";
import { HashRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Dashboard from "./components/Dashboard";
import SubjectsSection from "./components/SubjectsSection";
import QuizSection from "./components/QuizSection";
import {
    AINotesSection,
    AIPlannerSection,
    AISummarizerSection,
    AITutorSection
} from "./components/AIToolsSuite";
import AIFlashcardsSection from "./components/AIFlashcardsSection";
import SavedLibrarySection from "./components/SavedLibrarySection";
import ProgressSection from "./components/ProgressSection";
import Footer from "./components/Footer";
import AuthModal from "./components/AuthModal";
import AccountModal from "./components/AccountModal";

function ScrollToTop() {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
    }, [pathname]);
    return null;
}

export default function App() {
    return (
        <AuthProvider>
            <HashRouter>
                <ScrollToTop />
                <div className="app-shell">
                    <Navbar />
                    <main className="app-main">
                        <Routes>
                            <Route path="/" element={<Dashboard />} />
                            <Route path="/dashboard" element={<Dashboard />} />
                            <Route path="/subjects" element={<SubjectsSection />} />
                            <Route path="/quiz" element={<QuizSection />} />
                            <Route path="/tutor" element={<AITutorSection />} />
                            <Route path="/notes" element={<AINotesSection />} />
                            <Route path="/flashcards" element={<AIFlashcardsSection />} />
                            <Route path="/planner" element={<AIPlannerSection />} />
                            <Route path="/summarizer" element={<AISummarizerSection />} />
                            <Route path="/library" element={<SavedLibrarySection />} />
                            <Route path="/progress" element={<ProgressSection />} />
                            <Route path="*" element={<Navigate to="/" replace />} />
                        </Routes>
                    </main>
                    <Footer />
                </div>
                <AuthModal />
                <AccountModal />
            </HashRouter>
        </AuthProvider>
    );
}

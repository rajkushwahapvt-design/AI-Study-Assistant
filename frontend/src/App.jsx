import React from "react";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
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

export default function App() {
    return (
        <AuthProvider>
            <Navbar />
            <main>
                <Hero />
                <Dashboard />
                <SubjectsSection />
                <QuizSection />
                <AITutorSection />
                <AINotesSection />
                <AIFlashcardsSection />
                <AIPlannerSection />
                <AISummarizerSection />
                <SavedLibrarySection />
                <ProgressSection />
            </main>
            <Footer />
            <AuthModal />
            <AccountModal />
        </AuthProvider>
    );
}

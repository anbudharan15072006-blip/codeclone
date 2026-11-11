import React, { useState, useEffect } from 'react';
import { Sidebar, TabType } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { NewAnalysisView } from './components/NewAnalysisView';
import { CloneResultsView } from './components/CloneResultsView';
import { CodeComparisonView } from './components/CodeComparisonView';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { AboutView } from './components/AboutView';
import { api, HealthResponse } from './api';
import { Project, AnalysisRun, ClonePair } from '../server/types.js';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [currentAnalysis, setCurrentAnalysis] = useState<AnalysisRun | null>(null);
  const [clonePairs, setClonePairs] = useState<ClonePair[]>([]);
  const [selectedPair, setSelectedPair] = useState<ClonePair | null>(null);
  const [allAnalyses, setAllAnalyses] = useState<AnalysisRun[]>([]);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Initial load
  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const healthData = await api.getHealth();
      setHealth(healthData);

      const projData = await api.getProjects();
      setProjects(projData.projects);

      if (projData.projects.length > 0) {
        // Load the most recent project
        await loadProjectDetails(projData.projects[0].id);
      }
    } catch (err) {
      console.error('Error initializing data:', err);
    }
  };

  const loadProjectDetails = async (projectId: string) => {
    setIsLoading(true);
    try {
      const res = await api.getResults(projectId);
      setCurrentProject(res.project);
      setCurrentAnalysis(res.analysis);
      setClonePairs(res.clonePairs);
      if (res.clonePairs.length > 0) {
        setSelectedPair(res.clonePairs[0]);
      } else {
        setSelectedPair(null);
      }

      // Fetch history
      const hist = await api.getProjectHistory(projectId);
      setAllAnalyses(hist.analyses);
    } catch (err) {
      console.error('Error loading project details:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectProject = async (projectId: string) => {
    await loadProjectDetails(projectId);
    setActiveTab('clone_results');
  };

  const handleAnalysisComplete = async (projectId: string) => {
    const projData = await api.getProjects();
    setProjects(projData.projects);
    await loadProjectDetails(projectId);
    setActiveTab('clone_results');
  };

  const handleLoadDemo = async () => {
    setIsDemoLoading(true);
    try {
      const demoRes = await api.loadDemoProject();
      const projData = await api.getProjects();
      setProjects(projData.projects);
      setCurrentProject(demoRes.project);

      // Run analysis on demo project immediately
      const analyzeRes = await api.analyzeProject(demoRes.project.id, 0.75);
      await loadProjectDetails(demoRes.project.id);

      setActiveTab('clone_results');
    } catch (err: any) {
      alert('Failed to load demo project: ' + err.message);
    } finally {
      setIsDemoLoading(false);
    }
  };

  const handleSelectPairForComparison = (pair: ClonePair) => {
    setSelectedPair(pair);
    setActiveTab('code_comparison');
  };

  const handlePairUpdated = (updatedPair: ClonePair) => {
    setSelectedPair(updatedPair);
    setClonePairs(prev => prev.map(p => p.id === updatedPair.id ? updatedPair : p));
  };

  const handleRefreshResults = async () => {
    if (currentProject) {
      await loadProjectDetails(currentProject.id);
    }
  };

  const handleRefreshHealth = async () => {
    try {
      const healthData = await api.getHealth();
      setHealth(healthData);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 font-sans text-slate-100">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        health={health}
        activeProjectName={currentProject?.name}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Header */}
        <Header
          currentProject={currentProject}
          onNewAnalysisClick={() => setActiveTab('new_analysis')}
          onLoadDemoClick={handleLoadDemo}
          isDemoLoading={isDemoLoading}
        />

        {/* Dynamic Viewport */}
        <main className="flex-1 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              projects={projects}
              analyses={allAnalyses}
              onSelectProject={handleSelectProject}
              onNavigateToNewAnalysis={() => setActiveTab('new_analysis')}
              onLoadDemo={handleLoadDemo}
              isDemoLoading={isDemoLoading}
            />
          )}

          {activeTab === 'new_analysis' && (
            <NewAnalysisView
              onAnalysisComplete={handleAnalysisComplete}
              onLoadDemo={handleLoadDemo}
              isDemoLoading={isDemoLoading}
            />
          )}

          {activeTab === 'clone_results' && (
            <CloneResultsView
              project={currentProject}
              analysis={currentAnalysis}
              clonePairs={clonePairs}
              onSelectPairForComparison={handleSelectPairForComparison}
              onRefreshResults={handleRefreshResults}
            />
          )}

          {activeTab === 'code_comparison' && (
            <CodeComparisonView
              selectedPair={selectedPair}
              onPairUpdated={handlePairUpdated}
              onBackToResults={() => setActiveTab('clone_results')}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              projects={projects}
              analyses={allAnalyses}
              onSelectProject={handleSelectProject}
              onNavigateToNewAnalysis={() => setActiveTab('new_analysis')}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              health={health}
              onRefreshHealth={handleRefreshHealth}
            />
          )}

          {activeTab === 'about' && (
            <AboutView />
          )}
        </main>
      </div>
    </div>
  );
}

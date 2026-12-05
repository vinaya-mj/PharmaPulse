import React, { useState, useEffect } from 'react';
import { VideoPlayerModal, TUTORIAL_DATA } from './TutorialSection';

export const TutorialModal = ({ isOpen, onClose, initialTab = 'customer' }) => {
  const [activeTutorial, setActiveTutorial] = useState(TUTORIAL_DATA[initialTab] || TUTORIAL_DATA.customer);

  useEffect(() => {
    if (initialTab && TUTORIAL_DATA[initialTab]) {
      setActiveTutorial(TUTORIAL_DATA[initialTab]);
    }
  }, [initialTab]);

  if (!isOpen) return null;

  return (
    <VideoPlayerModal
      tutorial={activeTutorial}
      isOpen={isOpen}
      onClose={onClose}
    />
  );
};

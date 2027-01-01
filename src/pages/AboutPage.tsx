import React from 'react';
import AboutView from '../components/AboutPage';
import { useRouter } from '../router/RouterContext';

export const AboutPage: React.FC = () => {
  const { navigate } = useRouter();
  return <AboutView onBackToCurriculum={() => navigate('/khoa-hoc')} />;
};

export default AboutPage;

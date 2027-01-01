import React from 'react';
import { Geometry3DLab } from '../components/Geometry3DLab';
import { useRouter } from '../router/RouterContext';

export const Geometry3DPage: React.FC = () => {
  const { navigate } = useRouter();
  return <Geometry3DLab onBackToMath={() => navigate('/khoa-hoc/toan-10')} />;
};

export default Geometry3DPage;

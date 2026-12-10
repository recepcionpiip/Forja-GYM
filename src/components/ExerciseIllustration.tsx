import { useState } from 'react';
import type { Exercise } from '../domain/types';
import { exerciseGuides } from '../visuals/exercise-guides';
export default function ExerciseIllustration({
  exercise,
  detailed = false,
}: {
  exercise: Exercise;
  detailed?: boolean;
}) {
  const [failedId, setFailedId] = useState<string | null>(null);
  const guide = exerciseGuides[exercise.id];
  if (!guide || failedId === exercise.id)
    return <span className="visual-unavailable">Ilustración no disponible</span>;
  const imageId = exercise.id === 'leg-curl' ? 'seated-leg-curl' : exercise.id;
  return (
    <img
      className="exercise-illustration"
      src={`${import.meta.env.BASE_URL}exercise-art/${imageId}.webp`}
      alt={`${exercise.name}: ${guide.captions.join(' y ')}. Músculos principales destacados en verde.`}
      loading={detailed ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailedId(exercise.id)}
    />
  );
}

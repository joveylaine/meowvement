import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';

export default function CatDetails() {
  const { confirm, notify } = useDialog();
  const { id } = useParams();
  const [cat, setCat] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/cats/${id}`)
      .then((res) => setCat(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Something went wrong'));
  }, [id]);

  if (error) return <div><p className="error">{error}</p><Link to="/cats">Back to cats</Link></div>;
  if (!cat) return <p>Loading...</p>;

  return (
    <div>
      <Link to="/cats">&larr; Back to cats</Link>
      <div className="cat-detail">
        {cat.photo ? (
          <img src={UPLOADS_URL + cat.photo} alt={cat.name} />
        ) : (
          <div className="no-photo big">No photo</div>
        )}
        <div className="cat-detail-info">
          <h2>{cat.name}</h2>
          <p><strong>Breed:</strong> {cat.breed || 'Unknown'}</p>
          <p><strong>Gender:</strong> {cat.gender}</p>
          <p><strong>Age:</strong> {cat.age || 'Unknown'}</p>
          <p><strong>Color:</strong> {cat.color || 'Unknown'}</p>
          <p><strong>Vaccinated:</strong> {cat.vaccinated ? 'Yes' : 'No'}</p>
          <p><strong>Spayed / Neutered:</strong> {cat.neutered ? 'Yes' : 'No'}</p>
          <p><strong>About:</strong> {cat.description || 'No description yet.'}</p>
          <Link className="btn" to={`/cats/${cat.id}/adopt`}>Adopt this cat</Link>
        </div>
      </div>
    </div>
  );
}
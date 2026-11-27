import { useEffect, useState } from 'react';
import api from '../api/client';

// Mengambil data referensi (kategori & gedung) yang dipakai di banyak form/filter
export function useLookups() {
  const [categories, setCategories] = useState([]);
  const [buildings, setBuildings] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/buildings')])
      .then(([c, b]) => {
        setCategories(c.data);
        setBuildings(b.data);
      })
      .catch(() => {});
  }, []);

  return { categories, buildings };
}

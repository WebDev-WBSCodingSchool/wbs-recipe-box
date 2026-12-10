import { BrowserRouter, Route, Routes } from 'react-router';
import { RootLayout } from '@/layouts';
import { Home, NotFound } from '@/pages';

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route path='/' element={<RootLayout />}>
        <Route index element={<Home />} />
        <Route path='*' element={<NotFound />} />
      </Route>
    </Routes>
  </BrowserRouter>
);

export default App;

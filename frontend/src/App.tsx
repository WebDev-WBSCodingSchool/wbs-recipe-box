import { BrowserRouter, Route, Routes } from 'react-router';
import { ProtectedLayout, RootLayout } from '@/layouts';
import {
  Account,
  Collection,
  Home,
  Login,
  MyRecipes,
  NotFound,
  RecipeDetail,
  RecipeForm,
  Register
} from '@/pages';

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route path='/' element={<RootLayout />}>
        <Route index element={<Home />} />
        <Route path='login' element={<Login />} />
        <Route path='register' element={<Register />} />
        <Route path='recipes/:id' element={<RecipeDetail />} />
        <Route element={<ProtectedLayout />}>
          <Route path='account' element={<Account />} />
          <Route path='my-recipes' element={<MyRecipes />} />
          <Route path='my-recipes/new' element={<RecipeForm />} />
          <Route path='my-recipes/:id/edit' element={<RecipeForm />} />
          <Route path='collection' element={<Collection />} />
        </Route>
        <Route path='*' element={<NotFound />} />
      </Route>
    </Routes>
  </BrowserRouter>
);

export default App;

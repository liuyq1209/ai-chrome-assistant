import Button from 'antd/es/button';
import { ThemeProvider } from '@src/theme';

function IndexPopup() {
  return (
    <ThemeProvider>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          padding: 16,
          width: '200px',
        }}
      >
        <h1>
          Welcome to your <a href="https://www.plasmo.com">Plasmo</a>{' '}
          Extension-wgsqqq!
        </h1>
        <Button type="primary">Live long and prosper</Button>
      </div>
    </ThemeProvider>
  );
}

export default IndexPopup;

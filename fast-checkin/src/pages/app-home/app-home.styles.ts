import { css } from 'lit';

export const styles = css`
  :host {
    display: block;
    font-family: sans-serif;
  }

  .app-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem;
    background: #007bff;
    color: white;
  }

  .app-header button {
    background: none;
    border: none;
    color: white;
    font-size: 1.5rem;
    cursor: pointer;
  }

  #reader {
    width: 100%;
    max-width: 500px;
    margin: 0 auto 1rem;
  }

  .filters {
    display: flex;
    justify-content: space-around;
    padding: 1rem;
    background: #f1f1f1;
  }

  .filters button {
    padding: 0.5rem 1rem;
    border: none;
    background: white;
    border-radius: 4px;
    cursor: pointer;
  }

  .filters button.active {
    background: #007bff;
    color: white;
  }

  .status-list {
    width: 100%;
    border-collapse: collapse;
    margin-top: 1rem;
  }

  .status-list th, .status-list td {
    padding: 0.75rem;
    border-bottom: 1px solid #ccc;
    text-align: left;
  }

  .status.complete { color: green; }
  .status.ready { color: orange; }
  .status.error { color: red; }
`;

import "../css/CopyRight.scss";

const Copyright = () => {
  return (
    <div className="copyright" >
      <span>🇵🇱 Polska</span>
      <span>© {new Date().getFullYear()} KASAWA Sp. z o.o.</span>
    </div>
  );
};

export default Copyright;
export const verificationEmail = ({
  email,
  verificationCode,
}: {
  email: string;
  verificationCode: string;
}) => {
  return {
    to: email,
    subject: `[COCOA] email verification code`,
    html: `<div
        style="
          box-sizing: border-box;
          background-color: #ffffff;
          height: 700px;
          text-align: center;
          margin-top: 50px;
        "
      >
        <img
          src="https://haru-image.s3.ap-northeast-1.amazonaws.com/haru.png"
          alt="Haru Pet"
          style="width: 220px"
        />
  
        <div
          style="
            max-width: 700px;
            border-style: solid;
            border-width: 1px;
            border-color: #dfdfdf;
            border-radius: 8px;
            padding: 2rem;
            margin-left: auto;
            margin-right: auto;
          "
        >
          <h2>email verification code</h2>
          <span
            >email verification code</span
          >
          <div
              style="
                width: 100%;
                height: 100%;
                text-align: center;
                line-height: 50px;
              "
            >
              ${verificationCode}
            </div>
        </div>
      </div>`,
  };
};

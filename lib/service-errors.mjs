export const serviceStates = {
  unavailable:{title:'Not open yet',message:'This service is being prepared. Nothing has been submitted.',tone:'status'},
  loading:{title:'Working on your request',message:'Please wait before submitting again.',tone:'status'},
  AUTH_REQUIRED:{title:'Sign in to continue',message:'Your account is required to access this information.',tone:'status'},
  QUOTA_EXCEEDED:{title:'Your AI allowance is used up',message:'You can still read your history and manage your data.',tone:'status'},
  RATE_LIMITED:{title:'Please wait before trying again',message:'Too many requests were made. Follow the retry time shown by the service.',tone:'status'},
  VERSION_CONFLICT:{title:'There is a newer version',message:'Reload the latest version and review your changes before confirming.',tone:'alert'},
  SOURCE_UNAVAILABLE:{title:'A checked source is not available',message:'We cannot provide a source-backed answer to this request yet.',tone:'alert'},
  GENERATION_FAILED:{title:'The answer could not be completed',message:'Check the request status before retrying. No successful answer is shown.',tone:'alert'},
  PAYMENT_PENDING:{title:'Your payment is being checked',message:'Do not pay again while the order is pending. Access depends on verified payment status.',tone:'status'},
  DOWNLOAD_EXPIRED:{title:'This download link has expired',message:'Request a new link from your account. Access will be checked again.',tone:'status'},
  NETWORK_ERROR:{title:'We could not reach the service',message:'Check your connection. Your changes have not been confirmed as saved.',tone:'alert'},
};

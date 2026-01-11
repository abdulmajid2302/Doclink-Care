const FormProgress = ({ currentStep, totalSteps, onStepClick }) => {
  const steps = ['Personal', 'Professional', 'Clinic', 'Availability'];

  return (
    <div className="mb-8">
      <div className="flex justify-between">
        {steps.map((step, index) => (
          <button
            key={step}
            type="button"
            onClick={() => onStepClick(index + 1)}
            className={`flex flex-col items-center ${
              index < steps.length - 1 ? 'flex-1' : ''
            }`}
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 ${
                currentStep > index + 1
                  ? 'bg-green-500 text-white'
                  : currentStep === index + 1
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-500'
              }`}
            >
              {currentStep > index + 1 ? '✓' : index + 1}
            </div>
            <span
              className={`text-sm font-medium ${
                currentStep === index + 1 ? 'text-blue-600' : 'text-gray-500'
              }`}
            >
              {step}
            </span>
          </button>
        ))}
      </div>

      <div className="relative mt-5">
        <div className="absolute top-0 left-0 h-1 bg-gray-200 w-full -z-10"></div>
        <div
          className="absolute top-0 left-0 h-1 bg-blue-600 transition-all duration-300 -z-10"
          style={{
            width: `${((currentStep - 1) / (totalSteps - 1)) * 100}%`,
          }}
        ></div>
      </div>
    </div>
  );
};

export default FormProgress;

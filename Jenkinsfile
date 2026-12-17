/*
Pipeline Stages:

1. Checkout: Checks out the source code from the repository.
2. Install Dependencies: Installs project dependencies using npm ci.
3. Install Playwright Browser: Installs the selected browser. Settings come from .env.example (see playwright.config.ts).
4. Run Playwright Tests: Executes the selected Playwright test suite with the specified browser and mode (headless or headed).
5. Post Actions: Archives test reports and publishes the JUnit, Allure and HTML reports.
6. Email Notification: Sends an email notification with the build status and links to the reports.
7. Parameters: Allows users to select the test suite, browser, and mode for the test execution.
*/

pipeline {
  agent any
  tools {
    git 'Default'
  }
  options { timestamps() }
  parameters {
    choice(
      name: 'TEST_SUITE',
      choices: ['test:master', 'test:sanity', 'test:regression', 'test:e2e', 'test:api', 'test:web', 'test:datadriven'],
      description: 'Select the test suite to run'
    )
    choice(
      name: 'BROWSER',
      choices: ['chromium', 'firefox', 'webkit'],
      description: 'Select the browser for tests'
    )
    choice(
      name: 'MODE',
      choices: ['headless', 'headed'],
      description: 'Run tests in headless or headed mode'
    )
    booleanParam(
      name: 'RUN_DB_TESTS',
      defaultValue: true,
      description: 'Run the @db test. Untick it if Apache and MySQL (XAMPP) are not running on the Jenkins machine'
    )
    booleanParam(
      name: 'USE_REAL_API',
      defaultValue: false,
      description: 'Run the API tests against fakestoreapi.com instead of the local mock (api/mock/server.ts)'
    )
  }
  environment {
    NODE_ENV = 'test'
    CI = '1'
    PW_BROWSER = "${params.BROWSER ?: 'chromium'}"
    MOCK_API = "${params.USE_REAL_API ? '0' : '1'}"
    // Replaces the boolean parameter of the same name with the value the test checks for
    RUN_DB_TESTS = "${params.RUN_DB_TESTS ? '1' : '0'}"
    NPM_CONFIG_LOGLEVEL = 'warn' // npm notices go to stderr, which PowerShell prints as errors
  }
  stages {
    stage('🔄 Checkout') {
      steps {
        checkout scm
        // Results left by earlier builds would be reported again: one old Allure failure marks every later build UNSTABLE
        powershell '''
          foreach ($dir in 'allure-results', 'allure-report', 'reports', 'custom-report', 'test-results') {
            if (Test-Path $dir) { Remove-Item -Recurse -Force $dir -ErrorAction Stop }
          }
        '''
      }
    }
    stage('📦 Install Dependencies') {
      steps {
         powershell 'npm ci'
      }
    }
    stage('🤖 Install Playwright Browser') {
      steps {
        // A .env left by earlier builds would override newer values in .env.example
        powershell 'if (Test-Path .env) { Remove-Item -Force .env -ErrorAction Stop }'
        powershell 'npx playwright install --with-deps $env:PW_BROWSER'
      }
    }

    stage('▶️ Run Playwright Tests') {
      steps {
        script {
          def suite = params.TEST_SUITE
          def modeFlag = params.MODE == 'headed' ? '--headed' : ''
          powershell "npm run ${suite} -- ${modeFlag}"
        }
      }
    }
  }
  post {
    always {
      archiveArtifacts artifacts: 'reports/**,custom-report/**,allure-results/**', allowEmptyArchive: true
      junit testResults: 'reports/results.xml', allowEmptyResults: true
      allure includeProperties: false, results: [[path: 'allure-results']]
      publishHTML([
        allowMissing: true,
        alwaysLinkToLastBuild: true,
        keepAll: true,
        reportDir: 'reports',
        reportFiles: 'index.html',
        reportName: 'Playwright HTML Report'
      ])
      publishHTML([
        allowMissing: true,
        alwaysLinkToLastBuild: true,
        keepAll: true,
        reportDir: 'custom-report',
        reportFiles: '*.html',
        reportName: 'Custom Test Report'
      ])
      emailext(
        subject: "Jenkins Build: ${env.JOB_NAME} #${env.BUILD_NUMBER} - ${currentBuild.currentResult}",
        body: """
            <h2>Playwright Test Execution Report</h2>
            <p><b>Job:</b> ${env.JOB_NAME}</p>
            <p><b>Build:</b> #${env.BUILD_NUMBER}</p>
            <p><b>Status:</b> ${currentBuild.currentResult}</p>
            <p><b>Test Suite:</b> ${params.TEST_SUITE}</p>
            <p><b>Browser:</b> ${params.BROWSER}</p>
            <p>
              <a href="${env.BUILD_URL}">Open Jenkins Build</a> |
              <a href="${env.BUILD_URL}Playwright_20HTML_20Report">Open Playwright HTML Report</a> |
              <a href="${env.BUILD_URL}Custom_20Test_20Report">Open Custom Report</a>
            </p>
        """,
        to: "ashwaninamdeo21@gmail.com",
        mimeType: "text/html"
      )
    }
  }
}


